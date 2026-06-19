const express = require('express');
const PORT = 1234;
const axios = require('axios');
const request = require('request');
const app = express();
app.use(express.json());
const secret = 'sk_test_cpUQq8wDHbkvxKLScmN7tKFET1jkHd24PaiR5qBr';
const mongoose = require('mongoose')
const paymentModel = require('./payment');


const connectDb = () => {
  mongoose.connect('mongodb://omogunloyetaiwo5_db_user:v5v3uBXLAldnPKcW@ac-8e9zqoa-shard-00-00.dscj55g.mongodb.net:27017,ac-8e9zqoa-shard-00-01.dscj55g.mongodb.net:27017,ac-8e9zqoa-shard-00-02.dscj55g.mongodb.net:27017/Webhook?ssl=true&replicaSet=atlas-4fb2i9-shard-0&authSource=admin&appName=Cluster0')
    .then(() => {
      console.log('Connected to Db')
    })
    .catch((error) => {
      console.log('Error connecting to Db')
    })
}

connectDb();

app.post("/payment", async (req, res) => {
  try {
    const { productName, description, quantity, amount, email, name } = req.body;
    const reference = Date.now().toString().slice(-9);

    const payload = {
      amount: amount * quantity,
      redirect_url: `https://www.google.com`,
      notification_url: `https://payment-seq8.onrender.com/webhook`,
      currency: 'NGN',
      customer: {
        email,
        name
      },
      reference
    };

    const { data } = await axios.post('https://api.korapay.com/merchant/api/v1/charges/initialize', payload, {
      headers: {
        Authorization: `Bearer ${secret}`
      }
    });

    const payment = await paymentModel.create({
      productName,
      description,
      quantity,
      amount,
      reference: data.data.reference
    });

    res.status(200).json({
      message: 'Payment initialized successfully',
      data: data.data.checkout_url
    })
  } catch (error) {
    console.log(error);
    res.status(500).json({
      message: error.message
    })
  }
});


app.get('/verify', async (req, res) => {
  try {
    const { reference } = req.query;
    const payment = await paymentModel.findOne({ reference });

    if (!payment) {
      return res.status(404).json({
        message: 'Transaction not found'
      })
    };

    const { data } = await axios.get(`https://api.korapay.com/merchant/api/v1/charges/${reference}`, {
      headers: {
        Authorization: `Bearer ${secret}`
      }
    });

    if (data.status === true && data.data.status === 'success') {
      payment.status = 'successful';
      await payment.save();
      return res.status(200).json({
        message: 'Payment verified successfully'
      })
    } else if (data.status === true && data.data.status === 'processing') {
      payment.status = 'processing';
      await payment.save();
      return res.status(200).json({
        message: 'Payment is still processing'
      })
    } else if (data.status === true && data.data.status === 'failed') {
      payment.status = 'failed';
      await payment.save();
      return res.status(200).json({
        message: 'Payment failed'
      })
    }
  } catch (error) {
    console.log(error);
    res.status(500).json({
      message: error.message
    })
  }
})


app.post('/webhook', async (req, res) => {
  try {
    const { event, data } = req.body;
    const payment = await paymentModel.findOne({ reference: data.payment_reference });

    if (!payment) {
      return res.status(400).json({
        message: 'Transaction not found'
      })
    };

    if (event === 'charge.success' && data.status === 'success') {
      payment.status = 'successful'
      await payment.save();
    };

    res.send(true)
  } catch (error) {
    console.log(error);
    res.status(500).json({
      message: error.message
    })
  }
})

app.listen(PORT, () => {
  console.log(`Server is listening on Port: ${PORT}`)
})