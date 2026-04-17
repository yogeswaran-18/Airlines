const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const bcrypt = require('bcrypt');
const mongoose = require('mongoose');

const app = express();
app.use(cors());
app.use(bodyParser.json());
app.use(express.static('public'));

const ADMIN_KEY = 'supersecretadminkey';
const MONGO_URL = process.env.MONGO_URL || 'mongodb://127.0.0.1:27017/airline_reservation';

mongoose.connect(MONGO_URL, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(() => console.log('MongoDB connected'))
  .catch(err => console.error('MongoDB connection error:', err));

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  isAdmin: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }
});

const flightSchema = new mongoose.Schema({
  airline: String,
  source: String,
  destination: String,
  flightDate: Date,
  departureTime: String,
  arrivalTime: String,
  totalSeats: Number,
  availableSeats: Number,
  price: Number,
  createdAt: { type: Date, default: Date.now }
});

const bookingSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  flightId: { type: mongoose.Schema.Types.ObjectId, ref: 'Flight', required: true },
  seatNumber: { type: String, required: true },
  status: { type: String, enum: ['CONFIRMED', 'CANCELLED'], default: 'CONFIRMED' },
  amount: Number,
  paymentMode: { type: String, enum: ['card', 'upi', 'cash'], default: 'card' },
  bookingDate: { type: Date, default: Date.now }
});

const User = mongoose.model('User', userSchema);
const Flight = mongoose.model('Flight', flightSchema);
const Booking = mongoose.model('Booking', bookingSchema);

async function initSampleData() {
  const admin = await User.findOne({ email: 'admin@example.com' });
  if (!admin) {
    const hashed = await bcrypt.hash('adminpass', 10);
    await User.create({ name: 'Admin', email: 'admin@example.com', password: hashed, isAdmin: true });
  }

  const user = await User.findOne({ email: 'john@example.com' });
  if (!user) {
    const hashed = await bcrypt.hash('userpass', 10);
    await User.create({ name: 'John Doe', email: 'john@example.com', password: hashed });
  }

  const flights = await Flight.find();
  if (flights.length === 0) {
    await Flight.insertMany([
      { airline: 'AirFly', source: 'New York', destination: 'Los Angeles', flightDate: new Date('2026-04-05'), departureTime: '08:00', arrivalTime: '11:30', totalSeats: 180, availableSeats: 180, price: 250 },
      { airline: 'SkyJet', source: 'Chicago', destination: 'Miami', flightDate: new Date('2026-04-06'), departureTime: '09:30', arrivalTime: '13:00', totalSeats: 150, availableSeats: 150, price: 180 },
      { airline: 'CloudAir', source: 'San Francisco', destination: 'Seattle', flightDate: new Date('2026-04-07'), departureTime: '14:00', arrivalTime: '15:35', totalSeats: 120, availableSeats: 120, price: 120 }
    ]);
  }
}

mongoose.connection.once('open', initSampleData);

app.post('/api/register', async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) return res.status(400).json({ error: 'Missing fields' });

  try {
    const hashed = await bcrypt.hash(password, 10);
    const user = new User({ name, email, password: hashed });
    await user.save();
    res.json({ success: true, id: user._id });
  } catch (err) {
    console.error(err);
    if (err.code === 11000) return res.status(400).json({ error: 'Email already exists' });
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Missing fields' });

  try {
    const user = await User.findOne({ email });
    if (!user) return res.status(401).json({ error: 'Invalid email or password' });
    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return res.status(401).json({ error: 'Invalid email or password' });
    res.json({ id: user._id, name: user.name, isAdmin: user.isAdmin });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

app.get('/api/flights', async (req, res) => {
  try {
    const { source, destination, date } = req.query;
    const query = {};
    if (source) query.source = source;
    if (destination) query.destination = destination;
    if (date) query.flightDate = new Date(date);

    const flights = await Flight.find(query).sort({ flightDate: 1, departureTime: 1 });
    res.json(flights);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

app.get('/api/flights/:id', async (req, res) => {
  try {
    const flight = await Flight.findById(req.params.id);
    if (!flight) return res.status(404).json({ error: 'Flight not found' });
    res.json(flight);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/book', async (req, res) => {
  const { userId, flightId, seatNumber, paymentMode } = req.body;
  if (!userId || !flightId || !seatNumber || !paymentMode) return res.status(400).json({ error: 'Missing fields' });

  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const flight = await Flight.findById(flightId).session(session);
    if (!flight) throw new Error('Flight not found');
    if (flight.availableSeats <= 0) return res.status(409).json({ error: 'No seats available' });

    flight.availableSeats -= 1;
    await flight.save({ session });

    const booking = new Booking({
      userId,
      flightId,
      seatNumber,
      amount: flight.price,
      paymentMode
    });
    await booking.save({ session });

    await session.commitTransaction();
    session.endSession();

    res.json({ success: true, booking });
  } catch (err) {
    await session.abortTransaction();
    session.endSession();
    console.error(err);
    if (err.message === 'Flight not found') return res.status(404).json({ error: err.message });
    res.status(500).json({ error: err.message || 'Server error' });
  }
});

app.get('/api/bookings', async (req, res) => {
  const userId = req.query.userId;
  if (!userId) return res.status(400).json({ error: 'userId query required' });

  try {
    const bookings = await Booking.find({ userId }).populate('flightId').sort({ bookingDate: -1 });
    res.json(bookings);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

app.delete('/api/bookings/:id', async (req, res) => {
  const bookingId = req.params.id;
  const userId = req.query.userId;
  if (!userId) return res.status(400).json({ error: 'userId query required' });

  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const booking = await Booking.findOne({ _id: bookingId, userId, status: 'CONFIRMED' }).session(session);
    if (!booking) {
      await session.abortTransaction();
      session.endSession();
      return res.status(404).json({ error: 'Booking not found or already cancelled' });
    }

    booking.status = 'CANCELLED';
    await booking.save({ session });

    const flight = await Flight.findById(booking.flightId).session(session);
    if (flight) {
      flight.availableSeats += 1;
      await flight.save({ session });
    }

    await session.commitTransaction();
    session.endSession();

    res.json({ success: true });
  } catch (err) {
    await session.abortTransaction();
    session.endSession();
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

app.get('/api/admin/bookings', async (req, res) => {
  const { adminKey } = req.query;
  if (adminKey !== ADMIN_KEY) return res.status(401).json({ error: 'Admin auth failure' });

  try {
    const bookings = await Booking.find().populate('userId').populate('flightId').sort({ bookingDate: -1 });
    res.json(bookings);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/admin/flights', async (req, res) => {
  const { adminKey, airline, source, destination, flightDate, departureTime, arrivalTime, totalSeats, price } = req.body;
  if (adminKey !== ADMIN_KEY) return res.status(401).json({ error: 'Admin auth failure' });

  if (!airline || !source || !destination || !flightDate || !departureTime || !arrivalTime || !totalSeats || !price) return res.status(400).json({ error: 'Missing fields' });

  try {
    const flight = new Flight({
      airline,
      source,
      destination,
      flightDate: new Date(flightDate),
      departureTime,
      arrivalTime,
      totalSeats,
      availableSeats: totalSeats,
      price
    });
    await flight.save();
    res.json({ success: true, id: flight._id });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

app.put('/api/admin/flights/:id', async (req, res) => {
  const { adminKey, airline, source, destination, flightDate, departureTime, arrivalTime, totalSeats, price } = req.body;
  if (adminKey !== ADMIN_KEY) return res.status(401).json({ error: 'Admin auth failure' });

  try {
    const flight = await Flight.findById(req.params.id);
    if (!flight) return res.status(404).json({ error: 'Flight not found' });

    if (totalSeats) {
      const diff = totalSeats - flight.totalSeats;
      flight.availableSeats = Math.max(0, flight.availableSeats + diff);
      flight.totalSeats = totalSeats;
    }

    flight.airline = airline || flight.airline;
    flight.source = source || flight.source;
    flight.destination = destination || flight.destination;
    flight.flightDate = flightDate ? new Date(flightDate) : flight.flightDate;
    flight.departureTime = departureTime || flight.departureTime;
    flight.arrivalTime = arrivalTime || flight.arrivalTime;
    flight.price = price || flight.price;

    await flight.save();
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

app.delete('/api/admin/flights/:id', async (req, res) => {
  const adminKey = req.query.adminKey;
  if (adminKey !== ADMIN_KEY) return res.status(401).json({ error: 'Admin auth failure' });

  try {
    await Flight.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

app.listen(3000, () => {
  console.log('Server running on http://localhost:3000');
});
