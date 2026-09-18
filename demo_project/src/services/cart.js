// src/services/cart.js
import { add, multiply } from "../utils/math.js";
import { formatCurrency } from "../utils/format.js";

export class Cart {
  constructor() {
    this.items = [];
  }

  addItem(product, qty) {
    this.items.push({ product, qty });
  }

  removeItem(productId) {
    this.items = this.items.filter((i) => i.product.id !== productId);
  }

  getTotal() {
    return this.items.reduce((sum, i) => add(sum, multiply(i.product.price, i.qty)), 0);
  }

  getFormattedTotal() {
    return formatCurrency(this.getTotal());
  }
}

