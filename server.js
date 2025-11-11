// 1. Import Dependencies
require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

// 2. Initialize Express App
const app = express();
const PORT = process.env.PORT || 5000;

// 3. Middleware
app.use(cors());
app.use(express.json());

// 4. Connect to MongoDB
mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log('✅ Successfully connected to MongoDB!'))
    .catch(err => console.error('Error connecting to MongoDB:', err));

// 5. Define a Mongoose Schema and Model
const taskSchema = new mongoose.Schema({
    title: { type: String, required: true },
    status: {
        type: String,
        enum: ['active', 'completed', 'overdue'],
        default: 'active'
    },
    priority: { type: String, enum: ['Low', 'Medium', 'High'], default: 'Medium' },
    dueDate: { type: Date, default: null },
    category: { type: String, trim: true, default: 'General' },
    categoryColor: { type: String, default: '#6c757d' }
}, { timestamps: true });

const Task = mongoose.model('Task', taskSchema);

// 6. Define API Routes (Endpoints)

// GET /api/tasks - Fetch all tasks
app.get('/api/tasks', async (req, res) => {
    try {
        const { status, sortBy } = req.query;

        // Auto-update overdue tasks
        const now = new Date();
        await Task.updateMany(
            { status: 'active', dueDate: { $lt: now } },
            { $set: { status: 'overdue' } }
        );

        // Filtering logic
        const filterQuery = {};
        if (status === 'active') {
            filterQuery.status = 'active';
        } else if (status === 'completed') {
            filterQuery.status = 'completed';
        }
        // 'all' uses an empty filterQuery {}

        // Sorting logic
        let sortQuery = { createdAt: -1 }; // Default sort
        if (sortBy === 'dueDate') {
            sortQuery = { dueDate: 1 };
        } else if (sortBy === 'priority') {
            sortQuery = {
                'priority': {
                    $cond: {
                        if: { $eq: ['$priority', 'High'] }, then: 1,
                        else: {
                            $cond: { if: { $eq: ['$priority', 'Medium'] }, then: 2, else: 3 }
                        }
                    }
                }
            };
        }

        const tasks = await Task.find(filterQuery).sort(sortQuery);
        res.json(tasks);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error fetching tasks' });
    }
});

// POST /api/tasks - Create a new task
app.post('/api/tasks', async (req, res) => {
    try {
        const { title, priority, dueDate, category, categoryColor } = req.body;
        if (!title) {
            return res.status(400).json({ message: 'Title is required' });
        }
        const newTask = new Task({ title, priority, dueDate, category, categoryColor });
        const savedTask = await newTask.save();
        res.status(201).json(savedTask);
    } catch (err) {
        res.status(400).json({ message: 'Error adding task' });
    }
});

// PUT /api/tasks/:id - Update a task
app.put('/api/tasks/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;
        let updates = req.body;

        // If toggling completion, ensure we don't set an overdue task back to active
        if (status) {
            const task = await Task.findById(id);
            if (task.status === 'overdue' && status === 'active') {
                return res.status(400).json({ message: 'Overdue task cannot be set back to active' });
            }
            updates = { status };
        }

        const updatedTask = await Task.findByIdAndUpdate(id, updates, { new: true });

        if (!updatedTask) return res.status(404).json({ message: 'Task not found' });
        res.json(updatedTask);
    } catch (err) {
        res.status(500).json({ message: 'Server error updating task' });
    }
});

// DELETE /api/tasks/:id - Delete a task
app.delete('/api/tasks/:id', async (req, res) => {
    try {
        const deletedTask = await Task.findByIdAndDelete(req.params.id);
        if (!deletedTask) return res.status(404).json({ message: 'Task not found' });
        res.json({ message: 'Task deleted successfully' });
    } catch (err) {
        res.status(500).json({ message: 'Server error deleting task' });
    }
});

// 7. Start the Server
app.listen(PORT, () => {
    console.log(`🚀 Server is running on port ${PORT}`);
});