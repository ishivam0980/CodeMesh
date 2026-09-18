// src/utils/format.js

export function formatCurrency(amount) {
  return `₹${amount.toFixed(2)}`;
}

export function formatDate(date) {
  return new Date(date).toLocaleDateString("en-IN");
}

export function capitalize(str) {
  if (!str) return "";
  return str[0].toUpperCase() + str.slice(1);
}

