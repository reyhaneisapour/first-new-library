import { ParticleMorph, colorPresets } from "../src/index.js";

const container = document.getElementById("scene");
const input = document.getElementById("text-input");
const textButton = document.getElementById("text-btn");
const sphereButton = document.getElementById("sphere-btn");

const morph = new ParticleMorph({
  container,
  particleCount: 28000,
  text: "ZINAV",
  textFont: "700 86px Arial",
  morphDurationMs: 1400,
  colors: colorPresets.candyPlasma,
});

textButton.addEventListener("click", () => {
  morph.setText(input.value);
});

sphereButton.addEventListener("click", () => {
  morph.setSphere();
});

input.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    morph.setText(input.value);
  }
});
