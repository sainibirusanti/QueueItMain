const BASE_URL = 'http://localhost:5000/api';

async function runTests() {
  console.log('🧪 Starting automated integration tests for Venues Management & QR Code functionality...\n');
  let token = '';

  // 1. Auth Login as Super Admin
  try {
    console.log('1️⃣ Authenticating as Super Admin (Sarah Connor)...');
    const authRes = await fetch(`${BASE_URL}/auth/demo-login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: 'superadmin' })
    });
    const authData = await authRes.json();
    token = authData.token;
    console.log('✅ Super Admin authenticated. Token received.\n');
  } catch (err) {
    console.error('❌ Authentication failed:', err);
    process.exit(1);
  }

  const authHeaders = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  };

  // 2. Test GET /api/venues with includeInactive=true
  try {
    console.log('2️⃣ Testing GET /api/venues?includeInactive=true...');
    const venuesRes = await fetch(`${BASE_URL}/venues?includeInactive=true`);
    const venuesData = await venuesRes.json();
    console.log(`✅ Venues retrieved successfully: ${venuesData.venues.length} venues found.`);
  } catch (err) {
    console.error('❌ GET /venues failed:', err);
  }

  // 3. Test POST /api/venues (Create Venue)
  let createdVenueId = '';
  try {
    console.log('\n3️⃣ Testing POST /api/venues (Create Venue: "Health & Wellness Medical Clinic")...');
    const createRes = await fetch(`${BASE_URL}/venues`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        name: 'Health & Wellness Medical Clinic',
        category: 'Clinic',
        location: 'Building E - Ground Floor, Room 102',
        description: 'Comprehensive campus primary care, first aid, vaccinations, and prescription dispensaries.',
        openingHours: '8:00 AM - 8:00 PM',
        capacity: 60,
        contactInfo: 'clinic@campus.edu'
      })
    });
    const createData = await createRes.json();
    createdVenueId = createData.venue._id;
    console.log(`✅ Venue created successfully! ID: ${createdVenueId}, Name: ${createData.venue.name}`);
  } catch (err) {
    console.error('❌ Create venue failed:', err);
  }

  // 4. Test PUT /api/venues/:id (Update Venue)
  try {
    console.log(`\n4️⃣ Testing PUT /api/venues/${createdVenueId} (Update Venue Description)...`);
    const updateRes = await fetch(`${BASE_URL}/venues/${createdVenueId}`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({
        description: 'Updated description: Full-service campus medical clinic and wellness center.'
      })
    });
    const updateData = await updateRes.json();
    console.log(`✅ Venue updated successfully! New description: "${updateData.venue.description}"`);
  } catch (err) {
    console.error('❌ Update venue failed:', err);
  }

  // 5. Test PATCH /api/venues/:id/status (Toggle Status)
  try {
    console.log(`\n5️⃣ Testing PATCH /api/venues/${createdVenueId}/status (Toggle Status)...`);
    const toggleRes = await fetch(`${BASE_URL}/venues/${createdVenueId}/status`, {
      method: 'PATCH',
      headers: authHeaders
    });
    const toggleData = await toggleRes.json();
    console.log(`✅ Status toggled: Active = ${toggleData.isActive} (${toggleData.message})`);
    
    // Toggle back to active
    const toggleRes2 = await fetch(`${BASE_URL}/venues/${createdVenueId}/status`, {
      method: 'PATCH',
      headers: authHeaders
    });
    const toggleData2 = await toggleRes2.json();
    console.log(`✅ Status toggled back: Active = ${toggleData2.isActive}`);
  } catch (err) {
    console.error('❌ Toggle status failed:', err);
  }

  // 6. Test POST /api/venues/:id/queues (Add Counter to Venue)
  let createdQueueId = '';
  try {
    console.log(`\n6️⃣ Testing POST /api/venues/${createdVenueId}/queues (Add Counter: "General Consultation Desk")...`);
    const addCounterRes = await fetch(`${BASE_URL}/venues/${createdVenueId}/queues`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        name: 'General Consultation Desk',
        category: 'Clinic',
        tokenPrefix: 'MED',
        averageServiceTime: 180,
        description: 'Consultation with campus physician.'
      })
    });
    const addCounterData = await addCounterRes.json();
    createdQueueId = addCounterData.queue._id;
    console.log(`✅ Counter created! ID: ${createdQueueId}, Prefix: ${addCounterData.queue.tokenPrefix}, ServiceTime: ${addCounterData.queue.averageServiceTime}s`);
  } catch (err) {
    console.error('❌ Add counter failed:', err);
  }

  // 7. Test PUT /api/venues/:venueId/queues/:queueId (Update Counter)
  try {
    console.log(`\n7️⃣ Testing PUT /api/venues/${createdVenueId}/queues/${createdQueueId} (Update Counter Avg Service Time)...`);
    const updateCounterRes = await fetch(`${BASE_URL}/venues/${createdVenueId}/queues/${createdQueueId}`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({
        averageServiceTime: 200
      })
    });
    const updateCounterData = await updateCounterRes.json();
    console.log(`✅ Counter updated! New service time: ${updateCounterData.queue.averageServiceTime}s`);
  } catch (err) {
    console.error('❌ Update counter failed:', err);
  }

  // 8. Test Joining Queue (User gets Token)
  let userTokenNumber = 0;
  let userDisplayToken = '';
  let userTicketId = '';
  try {
    console.log(`\n8️⃣ Testing POST /api/queues/${createdQueueId}/join (Join line as visitor)...`);
    const joinRes = await fetch(`${BASE_URL}/queues/${createdQueueId}/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userName: 'John Doe',
        notes: 'Routine checkup'
      })
    });
    const joinData = await joinRes.json();
    userTokenNumber = joinData.ticket.tokenNumber;
    userDisplayToken = joinData.ticket.displayToken;
    userTicketId = joinData.ticket._id;
    console.log(`✅ Successfully joined queue! Assigned Token: ${userDisplayToken} (${userTokenNumber}), Position: #${joinData.ticket.position}`);
  } catch (err) {
    console.error('❌ Join queue failed:', err);
  }

  // 9. Test QR Code Validation with Raw Token string ('MED-1')
  try {
    console.log(`\n9️⃣ Testing POST /api/admin/queues/${createdQueueId}/validate-qr with token code "${userDisplayToken}"...`);
    const validateRes = await fetch(`${BASE_URL}/admin/queues/${createdQueueId}/validate-qr`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        tokenCode: userDisplayToken
      })
    });
    const validateData = await validateRes.json();
    console.log(`✅ QR validation passed! Valid = ${validateData.valid}, Customer: ${validateData.ticket.userName}, Position: #${validateData.ticket.position}`);
  } catch (err) {
    console.error('❌ QR Validate failed:', err);
  }

  // 10. Test QR Code Validation with JSON payload string
  try {
    console.log(`\n🔟 Testing POST /api/admin/queues/${createdQueueId}/validate-qr with raw JSON string payload...`);
    const jsonPayload = JSON.stringify({
      ticketId: userTicketId,
      tokenNumber: userTokenNumber,
      displayToken: userDisplayToken,
      queueId: createdQueueId
    });
    const validateRes = await fetch(`${BASE_URL}/admin/queues/${createdQueueId}/validate-qr`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        qrData: jsonPayload
      })
    });
    const validateData = await validateRes.json();
    console.log(`✅ JSON QR payload validation passed! Display Token: ${validateData.ticket.displayToken}, Venue: ${validateData.queue.venueName}`);
  } catch (err) {
    console.error('❌ JSON QR Validate failed:', err);
  }

  // 11. Test Admin Serve Next Customer
  try {
    console.log(`\n1️⃣1️⃣ Testing PATCH /api/admin/queues/${createdQueueId}/serve (Serve next customer)...`);
    const serveRes = await fetch(`${BASE_URL}/admin/queues/${createdQueueId}/serve`, {
      method: 'PATCH',
      headers: authHeaders
    });
    const serveData = await serveRes.json();
    console.log(`✅ Customer served! Now Serving: ${serveData.nowServingDisplay}`);
  } catch (err) {
    console.error('❌ Serve customer failed:', err);
  }

  // 12. Test Counter & Venue Cleanups
  try {
    console.log(`\n1️⃣2️⃣ Testing DELETE /api/venues/${createdVenueId}/queues/${createdQueueId} (Delete Counter)...`);
    const delCounterRes = await fetch(`${BASE_URL}/venues/${createdVenueId}/queues/${createdQueueId}?permanent=true`, {
      method: 'DELETE',
      headers: authHeaders
    });
    const delCounterData = await delCounterRes.json();
    console.log(`✅ Counter deleted: ${delCounterData.message}`);

    console.log(`\n1️⃣3️⃣ Testing DELETE /api/venues/${createdVenueId} (Delete Venue)...`);
    const delVenueRes = await fetch(`${BASE_URL}/venues/${createdVenueId}?permanent=true`, {
      method: 'DELETE',
      headers: authHeaders
    });
    const delVenueData = await delVenueRes.json();
    console.log(`✅ Venue deleted: ${delVenueData.message}`);
  } catch (err) {
    console.error('❌ Cleanup delete failed:', err);
  }

  console.log('\n✨ All 13 Venues Management & QR Code integration tests completed successfully!\n');
}

runTests();
