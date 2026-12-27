import mongoose from 'mongoose'
import { publicJson } from './plugins.js'

const productSchema = new mongoose.Schema(
  {
    exhibitorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ExhibitorProfile',
      required: true,
      index: true,
    },
    boothId: { type: mongoose.Schema.Types.ObjectId, ref: 'Booth' },
    name: { type: String, required: true, trim: true, maxlength: 180 },
    description: { type: String, required: true, maxlength: 5000 },
    category: { type: String, trim: true },
    imageUrls: [String],
    type: { type: String, enum: ['product', 'service'], default: 'product' },
    isPublished: { type: Boolean, default: false, index: true },
  },
  { timestamps: true },
)
productSchema.index({ name: 'text', description: 'text', category: 'text' })
publicJson(productSchema)
export const Product = mongoose.model('Product', productSchema)
