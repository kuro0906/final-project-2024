const dns = require('dns');
dns.setDefaultResultOrder('ipv4first'); // 強制 Node.js 優先使用 IPv4 解析網址

require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');

const User = require('./models/User');
const Order = require('./models/Order');
const auth = require('./middleware/auth');

const app = express();
app.use(express.json());
app.use(cors());
app.use(express.static('public'));

mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log('MongoDB 連線成功'))
    .catch(err => console.log(err));

app.post('/api/register', async (req, res) => {
    try {
        const { username, password } = req.body;
        const newUser = new User({ username, password });
        await newUser.save();
        res.status(201).json({ message: '註冊成功' });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

app.post('/api/login', async (req, res) => {
    const { username, password } = req.body;
    const user = await User.findOne({ username });
    if (!user) return res.status(400).json({ message: '找不到使用者' });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ message: '密碼錯誤' });

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '1h' });
    res.json({ token });
});

app.get('/api/orders', auth, async (req, res) => {
    const orders = await Order.find({ userId: req.user.id });
    res.json(orders);
});

app.post('/api/orders', auth, async (req, res) => {
    const { itemName, price } = req.body;
    const newOrder = new Order({ itemName, price, userId: req.user.id });
    await newOrder.save();
    res.json(newOrder);
});

app.delete('/api/orders/:id', auth, async (req, res) => {
    const order = await Order.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
    if (!order) return res.status(404).json({ message: '找不到訂單或無權限' });
    res.json({ message: '刪除成功' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`伺服器運行在 port ${PORT}`));
