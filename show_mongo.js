const mongoose = require('mongoose');

const MONGO_URL = process.env.MONGO_URL || 'mongodb://127.0.0.1:27017/airline_reservation';

mongoose.connect(MONGO_URL, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(async () => {
    console.log('--- MongoDB: Airline Reservation DB ---');
    
    // Fetch collections generically since models are in server.js
    const db = mongoose.connection.db;
    
    const flights = await db.collection('flights').find().toArray();
    console.log('\n--- FLIGHTS IN THE DATABASE ---');
    console.table(flights.map(f => ({
      Airline: f.airline,
      Route: `${f.source} to ${f.destination}`,
      Date: new Date(f.flightDate).toLocaleDateString(),
      Time: `${f.departureTime} - ${f.arrivalTime}`,
      Price: f.price,
      Seats: `${f.availableSeats}/${f.totalSeats}`
    })));

    const bookings = await db.collection('bookings').find().toArray();
    console.log('\n--- BOOKINGS IN THE DATABASE ---');
    console.table(bookings.map(f => ({
      Status: f.status,
      Seat: f.seatNumber,
      Amount: f.amount,
      Payment: f.paymentMode,
      Date: new Date(f.bookingDate).toLocaleDateString()
    })));

    mongoose.disconnect();
  })
  .catch(err => console.error('MongoDB connection error:', err));
