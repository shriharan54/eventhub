const express = require('express');
const router = express.Router();

// Webhook Verification (GET)
router.get('/webhook', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  const verifyToken = process.env.WHATSAPP_VERIFY_TOKEN || 'eventhub_verify_token';

  if (mode && token) {
    if (mode === 'subscribe' && token === verifyToken) {
      console.log('✅ WhatsApp Webhook verified successfully!');
      return res.status(200).send(challenge);
    } else {
      console.warn('❌ WhatsApp Webhook verification failed. Tokens mismatch.');
      return res.sendStatus(403);
    }
  }
  return res.sendStatus(400);
});

// Webhook Event Receiver (POST)
router.post('/webhook', (req, res) => {
  const body = req.body;

  // Log incoming events to verify delivery status tracking
  console.log('📬 Received WhatsApp Webhook Event:', JSON.stringify(body, null, 2));

  // WhatsApp webhook requires responding with a 200 OK status to acknowledge receipt
  return res.status(200).send('EVENT_RECEIVED');
});

module.exports = router;
