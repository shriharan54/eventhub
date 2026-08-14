const cleanPhoneNumber = (phone) => {
  if (!phone) return '';
  // Strip all non-numeric characters (including + sign)
  return phone.replace(/\D/g, '');
};

const sendWhatsAppReminder = async (toPhone, eventTitle, eventDate, eventLink) => {
  if (process.env.MOCK_WHATSAPP === 'true') {
    // Format the date and time beautifully for testing log visibility
    const dateObj = new Date(eventDate);
    const formattedDate = dateObj.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
    const formattedTime = dateObj.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
    
    console.log(`[MOCK] Sending WhatsApp reminder to ${toPhone}:`);
    console.log(`🔔 *EventHub Reminder*\n🏆 *${eventTitle}*\n📅 ${formattedDate}\n⏰ ${formattedTime}\n🔗 *Register now:* ${eventLink}`);
    
    console.log(`WhatsApp reminder sent successfully to ${toPhone} for "${eventTitle}"`);
    return { success: true, data: { message_id: 'mock_message_id_123' } };
  }

  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const token = process.env.WHATSAPP_ACCESS_TOKEN;

  if (!phoneId || !token) {
    console.error('WhatsApp API credentials (WHATSAPP_PHONE_NUMBER_ID or WHATSAPP_ACCESS_TOKEN) are missing.');
    return { success: false, error: 'Credentials missing' };
  }

  const cleanedPhone = cleanPhoneNumber(toPhone);
  if (!cleanedPhone) {
    console.error('Invalid WhatsApp number provided.');
    return { success: false, error: 'Invalid number' };
  }

  // Format the date and time beautifully
  const dateObj = new Date(eventDate);
  const formattedDate = dateObj.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  const formattedTime = dateObj.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });

  const messageText = `🔔 *EventHub Reminder*\n\n🏆 *${eventTitle}*\n📅 ${formattedDate}\n⏰ ${formattedTime}\n\nRegistration is still open!\n🔗 *Register now:* ${eventLink}`;

  const payload = {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to: cleanedPhone,
    type: 'text',
    text: {
      body: messageText
    }
  };

  try {
    const url = `https://graph.facebook.com/v20.0/${phoneId}/messages`;
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error?.message || `HTTP ${response.status} Error`);
    }

    console.log(`WhatsApp reminder sent successfully to ${toPhone} for "${eventTitle}"`);
    return { success: true, data };
  } catch (error) {
    console.error(`WhatsApp reminder failed for user ${toPhone}:`, error.message);
    return { success: false, error: error.message };
  }
};

module.exports = { sendWhatsAppReminder };
