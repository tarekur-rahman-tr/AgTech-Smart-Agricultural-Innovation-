import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDatabase } from '../config/db.js';
import Disease from '../models/Disease.js';

const diseases = [
  { name: 'Rice Blast', crop: 'Rice', symptoms: 'Diamond-shaped spots with gray centers on leaves.', treatment: 'Use resistant varieties, avoid too much nitrogen fertilizer, and apply a recommended fungicide.' },
  { name: 'Tomato Late Blight', crop: 'Tomato', symptoms: 'Dark, water-soaked patches on leaves and fruit.', treatment: 'Remove infected plants and apply a recommended fungicide. Avoid overhead watering.' },
  { name: 'Potato Early Blight', crop: 'Potato', symptoms: 'Ring-shaped brown spots on older leaves.', treatment: 'Rotate crops, remove infected leaves and apply a recommended fungicide.' },
  { name: 'Wheat Rust', crop: 'Wheat', symptoms: 'Orange-brown pustules on leaves and stems.', treatment: 'Plant resistant varieties and apply a recommended fungicide early.' },
  { name: 'Powdery Mildew', crop: 'Many crops', symptoms: 'White powder-like coating on leaves.', treatment: 'Improve air flow between plants and apply sulfur-based or recommended fungicide.' },
  { name: 'Leaf Curl', crop: 'Chili', symptoms: 'Curled, thickened and yellowing leaves.', treatment: 'Control whiteflies, remove infected plants and use clean seedlings.' }
];

try {
  await connectDatabase();
  for (const disease of diseases) {
    await Disease.updateOne({ name: disease.name }, { $set: disease }, { upsert: true });
  }
  console.log(`Seeded ${diseases.length} disease records.`);
} catch (error) {
  console.error('Seed failed:', error);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
