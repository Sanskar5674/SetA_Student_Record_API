const express = require('express');
const mongoose = require('mongoose');

const PORT = 3000;
const MONGO_URI = 'mongodb://127.0.0.1:27017/studentDB';

const studentSchema = new mongoose.Schema({
  name: { type: String, required: [true, 'name is required'], trim: true },
  age: { type: Number, required: [true, 'age is required'] },
  course: { type: String, required: [true, 'course is required'], trim: true },
  branch: { type: String, required: [true, 'branch is required'], trim: true }
});

const Student = mongoose.model('Student', studentSchema, 'students');

const app = express();
app.use(express.json());

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id) && String(new mongoose.Types.ObjectId(id)) === String(id).toLowerCase();

const handleError = (err, res) => {
  if (err.name === 'ValidationError') {
    const details = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ message: 'Validation failed', errors: details });
  }
  if (err.name === 'CastError') {
    return res.status(400).json({ message: `Invalid value for field '${err.path}'` });
  }
  return res.status(500).json({ message: 'Internal server error' });
};

app.post('/students', async (req, res) => {
  try {
    const student = await Student.create(req.body);
    res.status(201).json(student);
  } catch (err) {
    handleError(err, res);
  }
});

app.get('/students', async (req, res) => {
  try {
    const students = await Student.find();
    res.status(200).json(students);
  } catch (err) {
    handleError(err, res);
  }
});

app.put('/students/:id', async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ message: 'Invalid student ID' });
    }
    if (!req.body || Object.keys(req.body).length === 0) {
      return res.status(400).json({ message: 'Request body cannot be empty' });
    }
    const updated = await Student.findByIdAndUpdate(
      id,
      { $set: req.body },
      { new: true, runValidators: true }
    );
    if (!updated) {
      return res.status(404).json({ message: 'Student not found' });
    }
    res.status(200).json(updated);
  } catch (err) {
    handleError(err, res);
  }
});

app.delete('/students/:id', async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ message: 'Invalid student ID' });
    }
    const deleted = await Student.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ message: 'Student not found' });
    }
    res.status(200).json({ message: 'Student deleted successfully' });
  } catch (err) {
    handleError(err, res);
  }
});

app.use((req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Invalid JSON in request body' });
  }
  res.status(500).json({ message: 'Internal server error' });
});

mongoose
  .connect(MONGO_URI, { serverSelectionTimeoutMS: 5000 })
  .then(() => {
    console.log('Connected to MongoDB: studentDB');
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('MongoDB connection failed:', err.message);
    process.exit(1);
  });

mongoose.connection.on('error', (err) => {
  console.error('MongoDB error:', err.message);
});
