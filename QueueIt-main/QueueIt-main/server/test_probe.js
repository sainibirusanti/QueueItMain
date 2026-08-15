async function probe() {
  const res = await fetch('http://localhost:5000/api/auth/demo-login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ role: 'superadmin' })
  });
  console.log('Status:', res.status);
  const data = await res.json();
  console.log('Body:', data);

  const venuesRes = await fetch('http://localhost:5000/api/venues?includeInactive=true');
  console.log('Venues status:', venuesRes.status);
  const venuesData = await venuesRes.json();
  console.log('Venues response:', venuesData);
}
probe();
