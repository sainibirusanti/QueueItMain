// Robust Zero-Download In-Memory DB & Model Engine for Instant Setup
import bcrypt from 'bcryptjs';

class InMemoryCollection {
  constructor(name) {
    this.name = name;
    this.data = [];
  }

  _generateId() {
    return Math.random().toString(36).substring(2, 10) + Math.random().toString(36).substring(2, 10);
  }

  _matchesQuery(doc, query = {}) {
    for (const key of Object.keys(query)) {
      if (key === '$or') {
        const matchesAny = query.$or.some(subQuery => this._matchesQuery(doc, subQuery));
        if (!matchesAny) return false;
        continue;
      }
      if (key === '_id') {
        const docId = doc._id ? doc._id.toString() : '';
        const qId = query._id ? query._id.toString() : '';
        if (docId !== qId) return false;
        continue;
      }
      if (key === 'email') {
        if (query.email?.$in) {
          if (!query.email.$in.includes(doc.email)) return false;
        } else if (doc.email?.toLowerCase() !== query.email?.toLowerCase()) {
          return false;
        }
        continue;
      }
      if (typeof query[key] === 'object' && query[key]?.$regex) {
        const regex = new RegExp(query[key].$regex, query[key].$options || '');
        if (!regex.test(doc[key] || '')) return false;
        continue;
      }
      if (typeof query[key] === 'object' && query[key]?.$in) {
        const val = doc[key] ? doc[key].toString() : '';
        const inList = query[key].$in.map(v => v ? v.toString() : '');
        if (!inList.includes(val)) return false;
        continue;
      }
      if (doc[key] !== query[key]) {
        return false;
      }
    }
    return true;
  }

  async countDocuments(query = {}) {
    return this.data.filter(d => this._matchesQuery(d, query)).length;
  }

  find(query = {}) {
    const results = this.data.filter(d => this._matchesQuery(d, query)).map(d => this._wrapDoc(d));
    return new QueryCursor(results);
  }

  findOne(query = {}) {
    const found = this.data.find(d => this._matchesQuery(d, query));
    return new QueryCursor(found ? this._wrapDoc(found) : null);
  }

  findById(id) {
    if (!id) return new QueryCursor(null);
    const found = this.data.find(d => d._id?.toString() === id.toString());
    return new QueryCursor(found ? this._wrapDoc(found) : null);
  }

  async create(docData) {
    const newDoc = {
      _id: this._generateId(),
      ...docData,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    if (newDoc.password && !newDoc.password.startsWith('$2')) {
      newDoc.password = await bcrypt.hash(newDoc.password, 10);
    }

    if (newDoc.queue && Array.isArray(newDoc.queue)) {
      newDoc.queue = newDoc.queue.map(qItem => ({
        _id: qItem._id || this._generateId(),
        ...qItem
      }));
    }

    this.data.push(newDoc);
    return this._wrapDoc(newDoc);
  }

  async insertMany(docs) {
    const created = [];
    for (const d of docs) {
      created.push(await this.create(d));
    }
    return created;
  }

  async findByIdAndUpdate(id, update, options = {}) {
    const doc = this.data.find(d => d._id?.toString() === id?.toString());
    if (!doc) return null;

    if (update.$push) {
      for (const [k, v] of Object.entries(update.$push)) {
        if (!doc[k]) doc[k] = [];
        doc[k].push({ _id: this._generateId(), ...v });
      }
    }

    if (update.$set) {
      Object.assign(doc, update.$set);
    } else {
      const cleanUpdate = { ...update };
      delete cleanUpdate.$push;
      delete cleanUpdate.$set;
      Object.assign(doc, cleanUpdate);
    }

    doc.updatedAt = new Date();
    return this._wrapDoc(doc);
  }

  async updateOne(query, update) {
    const doc = this.data.find(d => this._matchesQuery(d, query));
    if (!doc) return { modifiedCount: 0 };

    if (update.$push) {
      for (const [k, v] of Object.entries(update.$push)) {
        if (!doc[k]) doc[k] = [];
        doc[k].push({ _id: this._generateId(), ...v });
      }
    }

    if (update.$set) {
      for (const [k, v] of Object.entries(update.$set)) {
        if (k.includes('.$.')) {
          const [arrName, field] = k.split('.$.');
          if (doc[arrName] && Array.isArray(doc[arrName])) {
            const match = doc[arrName].find(item => item.tokenNumber === query['history.tokenNumber']);
            if (match) match[field] = v;
          }
        } else {
          doc[k] = v;
        }
      }
    }

    return { modifiedCount: 1 };
  }

  async findOneAndUpdate(query, update, options = {}) {
    const doc = this.data.find(d => this._matchesQuery(d, query));
    if (!doc) return null;
    Object.assign(doc, update);
    doc.updatedAt = new Date();
    return this._wrapDoc(doc);
  }

  async findByIdAndDelete(id) {
    if (!id) return null;
    const idx = this.data.findIndex(d => d._id?.toString() === id?.toString());
    if (idx === -1) return null;
    const [deleted] = this.data.splice(idx, 1);
    return this._wrapDoc(deleted);
  }

  async deleteOne(query) {
    const idx = this.data.findIndex(d => this._matchesQuery(d, query));
    if (idx === -1) return { deletedCount: 0 };
    this.data.splice(idx, 1);
    return { deletedCount: 1 };
  }

  async deleteMany(query = {}) {
    const initialLen = this.data.length;
    this.data = this.data.filter(d => !this._matchesQuery(d, query));
    return { deletedCount: initialLen - this.data.length };
  }

  _wrapDoc(rawDoc) {
    const self = this;
    if (!rawDoc) return null;

    // Helper for subdocument .id() in queue array
    if (rawDoc.queue && Array.isArray(rawDoc.queue)) {
      rawDoc.queue.forEach(item => {
        if (!item._id) item._id = self._generateId();
      });
      rawDoc.queue.id = function(subId) {
        return this.find(item => item._id?.toString() === subId?.toString()) || null;
      };
    }

    const wrapper = {
      ...rawDoc,
      _id: rawDoc._id,
      toObject() {
        const copy = { ...this };
        delete copy.save;
        delete copy.toObject;
        delete copy.matchPassword;
        return JSON.parse(JSON.stringify(copy));
      },
      async save() {
        for (const [k, v] of Object.entries(this)) {
          if (typeof v !== 'function') {
            rawDoc[k] = v;
          }
        }
        rawDoc.updatedAt = new Date();
        const idx = self.data.findIndex(d => d._id?.toString() === rawDoc._id?.toString());
        if (idx >= 0) {
          self.data[idx] = rawDoc;
        } else {
          self.data.push(rawDoc);
        }
        return self._wrapDoc(rawDoc);
      },
      async matchPassword(enteredPassword) {
        return await bcrypt.compare(enteredPassword, rawDoc.password);
      }
    };
    return wrapper;
  }
}

class QueryCursor {
  constructor(results) {
    this.results = results;
  }

  populate(field, select) {
    // Basic mock populate
    return this;
  }

  sort(sortObj) {
    // Sort implementation if needed
    return this;
  }

  select(fields) {
    return this;
  }

  then(resolve, reject) {
    return Promise.resolve(this.results).then(resolve, reject);
  }

  catch(reject) {
    return Promise.resolve(this.results).catch(reject);
  }

  map(fn) {
    return this.results.map(fn);
  }

  filter(fn) {
    return this.results.filter(fn);
  }

  get length() {
    return this.results.length;
  }

  [Symbol.iterator]() {
    return this.results[Symbol.iterator]();
  }
}

export const inMemoryDB = {
  users: new InMemoryCollection('users'),
  venues: new InMemoryCollection('venues'),
  queues: new InMemoryCollection('queues'),
  analyticsLogs: new InMemoryCollection('analyticsLogs')
};
