const express = require('express');
const cors = require('cors');
const expenseRoutes = require('./routes/expenses');

const planRoutes = require('./routes/plan');
const simulationRoutes = require('./routes/simulation');

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors({ origin: 'http://localhost:5173' }));
app.use(express.json());

// API Mounting
app.use('/api/expenses', expenseRoutes);
app.use('/api', planRoutes);
app.use('/api/simulation', simulationRoutes);

app.get('/', (req, res) => {
    res.json({ message: 'Settlr API running...' });
});

app.listen(PORT, () => {
    console.log(`Settlr Transactional Core is actively listening on port ${PORT}`);
});
