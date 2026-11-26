const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Product name is required."],
      trim: true,
      maxlength: [120, "Product name must be 120 characters or fewer."]
    },
    description: {
      type: String,
      default: "",
      maxlength: [2000, "Description must be 2000 characters or fewer."]
    },
    category: {
      type: String,
      required: [true, "Product category is required."],
      enum: {
        values: ["electronics", "apparel", "books", "home"],
        message: "Category must be electronics, apparel, books, or home."
      }
    },
    price: {
      type: Number,
      required: [true, "Product price is required."],
      min: [0, "Price must be greater than or equal to 0."]
    },
    quantity: {
      type: Number,
      default: 0,
      min: [0, "Quantity must be greater than or equal to 0."]
    },
    inStock: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Product", productSchema);
