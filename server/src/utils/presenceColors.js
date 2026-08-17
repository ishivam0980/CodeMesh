const COLORS = [
  "#f78166", // coral orange
  "#79c0ff", // sky blue
  "#56d364", // mint green
  "#e3b341", // gold yellow
  "#d2a8ff", // lilac purple
  "#ff7b72", // pinkish red
  "#58a6ff", // ocean blue
  "#3fb950", // emerald green
];

/**
 * Returns a distinct presence color from the predefined palette
 * @param {number} index
 * @returns {string}
 */
export const getColor = (index = 0) => {
  return COLORS[Math.abs(index) % COLORS.length];
};

export default {
  COLORS,
  getColor,
};
