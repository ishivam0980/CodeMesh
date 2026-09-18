// src/main.js
import { Cart } from "./services/cart.js";
import { formatDate } from "./utils/format.js";

function createOrder(products) {
  const cart = new Cart();
  products.forEach((p) => cart.addItem(p, 1));
  return cart;
}

function printReceipt(cart) {
  console.log("=== Receipt ===");
  console.log(`Date: ${formatDate(new Date())}`);
  console.log(`Total: ${cart.getFormattedTotal()}`);
}

const products = [
  { id: 1, name: "Notebook", price: 120 },
  { id: 2, name: "Pen", price: 30 },
];

const myCart = createOrder(products);
printReceipt(myCart);

