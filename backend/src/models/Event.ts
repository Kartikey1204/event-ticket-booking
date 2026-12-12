import { Schema, model } from 'mongoose';

export const CATEGORIES = ['concert', 'conference', 'sports', 'theatre'];

const eventSchema = new Schema(
  {
    eventCode: { type: String, required: true, unique: true, trim: true, uppercase: true },
    name: { type: String, required: true, trim: true },
    venue: { type: String, required: true, trim: true },
    category: { type: String, required: true, enum: CATEGORIES },
    date: { type: Date, required: true },
    price: { type: Number, required: true, min: 0 },
    seatsAvailable: { type: Number, required: true, min: 0 },
  },
  { timestamps: true }
);

export const Event = model('Event', eventSchema);