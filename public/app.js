const searchSection = document.getElementById('searchSection');
const bookingSection = document.getElementById('bookingSection');
const adminSection = document.getElementById('adminSection');
const userPanel = document.getElementById('userPanel');
const userName = document.getElementById('userName');
const loginLink = document.getElementById('loginLink');
const btnLogout = document.getElementById('btnLogout');

const btnSearch = document.getElementById('btnSearch');
const btnAdminKey = document.getElementById('btnAdminLogin');
const btnAddFlight = document.getElementById('btnAddFlight');

let currentUser = null;
let currentAdminKey = '';
let selectedFlight = null;

function show(element) { element.classList.remove('hidden'); }
function hide(element) { element.classList.add('hidden'); }

// Check if user is logged in on page load
function checkLoginStatus() {
  const userData = localStorage.getItem('currentUser');
  const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';

  if (userData && isLoggedIn) {
    currentUser = JSON.parse(userData);
    showLoggedInState();
  } else {
    showLoggedOutState();
  }
}

function showLoggedInState() {
  userName.textContent = `Welcome, ${currentUser.name}`;
  show(userPanel);
  hide(loginLink);
  show(searchSection);
  show(bookingSection);
  show(adminSection);
  loadBookings();
}

function showLoggedOutState() {
  hide(userPanel);
  show(loginLink);
  show(searchSection);   // show search widget for guests too
  hide(bookingSection);
  hide(adminSection);
  // Clear any existing content
  document.getElementById('results').innerHTML = '';
}

function logout() {
  localStorage.removeItem('currentUser');
  localStorage.removeItem('isLoggedIn');
  currentUser = null;
  currentAdminKey = '';
  showLoggedOutState();
  // Redirect to login page
  window.location.href = 'login.html';
}

// Logout button handler
btnLogout.onclick = logout;

btnSearch.onclick = async () => {
  const source = document.getElementById('sourceInput').value.trim();
  const destination = document.getElementById('destinationInput').value.trim();
  const date = document.getElementById('dateInput').value;

  let url = '/api/flights?';
  if (source) url += `source=${encodeURIComponent(source)}&`;
  if (destination) url += `destination=${encodeURIComponent(destination)}&`;
  if (date) url += `date=${encodeURIComponent(date)}&`;

  const res = await fetch(url);
  const data = await res.json();
  const results = document.getElementById('results');
  results.innerHTML = '';

  if (!data.length) {
    results.textContent = 'No flights found.';
    return;
  }

  data.forEach(f => {
    const card = document.createElement('div'); card.className='flight-card';
    card.innerHTML = `
      <div class="fc-airline">
        <div style="background:#f2f2f2; width:32px; height:32px; border-radius:50%; display:flex; align-items:center; justify-content:center; font-weight:900; color:#555;">${f.airline.charAt(0)}</div>
        <div class="fc-airline-name">${f.airline}</div>
      </div>
      <div class="fc-time-col">
        <div class="fc-time">${f.departureTime}</div>
        <div class="fc-city">${f.source}</div>
      </div>
      <div class="fc-time-col">
        <div class="fc-duration">Flight</div>
        <div class="fc-city">→</div>
      </div>
      <div class="fc-time-col">
        <div class="fc-time">${f.arrivalTime}</div>
        <div class="fc-city">${f.destination}</div>
      </div>
      <div class="fc-pricing">
        <span class="fc-price">$${Number(f.price).toFixed(2)}</span>
        <span class="fc-seats">${f.availableSeats} seats left</span>
      </div>
    `;
    const btn = document.createElement('button'); btn.className = 'fc-book-btn'; btn.textContent = 'BOOK NOW';
    btn.disabled = f.availableSeats <= 0;
    if (btn.disabled) btn.textContent = 'SOLD OUT';
    btn.onclick = () => openBookingModal(f);
    card.querySelector('.fc-pricing').appendChild(btn);
    results.appendChild(card);
  });
};

function openBookingModal(flight) {
  selectedFlight = flight;
  const depDate = flight.flightDate ? new Date(flight.flightDate).toLocaleDateString() : '';
  document.getElementById('flightDetails').innerHTML = `
    <p><strong>${flight.airline}</strong> &nbsp; ${flight.source} → ${flight.destination}</p>
    <p>📅 ${depDate} &nbsp; 🕐 ${flight.departureTime} – ${flight.arrivalTime}</p>
    <p>💺 Available Seats: ${flight.availableSeats} &nbsp; 💰 Price: $${Number(flight.price).toFixed(2)}</p>`;
  show(document.getElementById('flightModal'));
}

document.getElementById('closeModal').onclick = () => hide(document.getElementById('flightModal'));

document.getElementById('btnConfirmBooking').onclick = async () => {
  const seatNumber = document.getElementById('seatInput').value.trim();
  const paymentMode = document.getElementById('paymentMode').value;

  const msg = document.getElementById('bookingMessage');
  if (!seatNumber) return msg.textContent='Seat is required';

  const res = await fetch('/api/book', { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({ userId: currentUser.id, flightId:selectedFlight._id, seatNumber, paymentMode }) });
  const data = await res.json();
  if (!res.ok) {
    msg.style.color='red'; msg.textContent=data.error||' booking failed';
    return;
  }
  msg.style.color='green'; msg.textContent='Booking successful!';
  hide(document.getElementById('flightModal'));
  await loadBookings();
  await btnSearch.click();
};

async function loadBookings() {
  const res = await fetch(`/api/bookings?userId=${currentUser.id}`);
  const data = await res.json();
  const container = document.getElementById('myBookings');
  container.innerHTML = '';

  if (!data.length) { container.textContent = 'No bookings yet.'; return; }

  data.forEach(b => {
    const flight = b.flightId || {};
    const card = document.createElement('div'); card.className='booking-card';
    const btn = document.createElement('button'); btn.className='bc-cancel-btn'; btn.textContent='Cancel';
    btn.disabled = b.status === 'CANCELLED';
    btn.onclick = async () => {
      if (!confirm('Cancel booking?')) return;
      const r2 = await fetch(`/api/bookings/${b._id}?userId=${currentUser.id}`, { method:'DELETE' });
      const d2 = await r2.json(); if (!r2.ok) return alert(d2.error || 'Error');
      await loadBookings();
      await btnSearch.click();
    };
    const depDate = flight.flightDate ? new Date(flight.flightDate).toLocaleDateString() : 'N/A';
    card.innerHTML = `
      <div class="bc-info">
        <strong>${flight.airline || 'N/A'}</strong> &nbsp; ${flight.source || ''} → ${flight.destination || ''}
        <div class="bc-details">
          Departure: ${depDate} at ${flight.departureTime || 'N/A'}<br>
          Seat: ${b.seatNumber} | Paid: $${Number(b.amount).toFixed(2)}<br>
          <span class="bc-status ${b.status === 'CANCELLED' ? 'cancelled' : 'confirmed'}">${b.status}</span>
        </div>
      </div>
    `;
    card.appendChild(btn);
    container.appendChild(card);
  });
}

btnAdminKey.onclick = async () => {
  const key = document.getElementById('adminKey').value.trim();
  currentAdminKey = key;
  const res = await fetch(`/api/admin/bookings?adminKey=${encodeURIComponent(key)}`);
  if (!res.ok) return alert('Invalid admin key');
  show(document.getElementById('adminPanel'));
  await loadAllBookings();
};

btnAddFlight.onclick = async () => {
  const body = {
    adminKey: currentAdminKey,
    airline: document.getElementById('flightAirline').value.trim(),
    source: document.getElementById('flightSource').value.trim(),
    destination: document.getElementById('flightDestination').value.trim(),
    flight_date: document.getElementById('flightDate').value,
    departure_time: document.getElementById('flightDeparture').value,
    arrival_time: document.getElementById('flightArrival').value,
    total_seats: Number(document.getElementById('flightSeats').value),
    price: Number(document.getElementById('flightPrice').value)
  };
  const res = await fetch('/api/admin/flights', { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body) });
  const data = await res.json();
  if (!res.ok) return alert(data.error || 'Could not add flight');
  alert('Flight added');
};

async function loadAllBookings() {
  const res = await fetch(`/api/admin/bookings?adminKey=${encodeURIComponent(currentAdminKey)}`);
  const data = await res.json();
  const container = document.getElementById('allBookings');
  container.innerHTML = '';
  if (!data.length) { container.textContent='No bookings yet.'; return; }
  data.forEach(b => {
    const user = b.userId || {};
    const flight = b.flightId || {};
    const d = document.createElement('div'); d.className='booking-card';
    d.innerHTML = `<b>${user.name || 'Unknown'}</b> &nbsp; ${flight.airline || ''} &nbsp; ${flight.source || ''}→${flight.destination || ''}<br>📅 ${flight.flightDate ? new Date(flight.flightDate).toLocaleDateString() : 'N/A'} | Seat: ${b.seatNumber} | <span class="bc-status ${b.status === 'CANCELLED' ? 'cancelled' : 'confirmed'}">${b.status}</span> | $${Number(b.amount).toFixed(2)}<br>🕐 Booked: ${new Date(b.bookingDate).toLocaleString()}`;
    container.appendChild(d);
  });
}

// Keep admin and search visible state after sign-in
if (localStorage.getItem('airline_user')) {
  // not needed now
}

// Initialize login status check on page load
document.addEventListener('DOMContentLoaded', checkLoginStatus);
