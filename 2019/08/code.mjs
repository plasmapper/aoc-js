import { delay, Console, PixelMap } from "../../utility.mjs";

const whiteColorIndex = 1;
const whiteColor = "#ffffff";

export default class  {
  /**
   * @param {Console} solConsole Solution console.
   * @param {HTMLElement} visContainer Visualization container.
   */
  constructor(solConsole, visContainer) {
    this.isSolving = false;
    this.isStopping = false;
    this.solConsole = typeof solConsole !== "undefined" ? solConsole : new Console();
    this.visContainer = visContainer;
  }
  
  /**
    * Parses the puzzle input.
    * @param {string} input Puzzle input.
    * @returns {number[]} Image data.
    */
  parse(input) {
    let consoleLine = this.solConsole.addLine("Parsing...");

    input = input.trim();
    if (!/^[012]+$/.test(input))
      throw new Error("Invalid input data");
    let imageData = input.split("").map(e => parseInt(e));

    consoleLine.innerHTML += " done.";
    return imageData;
  }

  /**
   * Finds the number of 1 digits multiplied by the number of 2 digits on the layer with fewest 0 digits (part 1) or the image (part 2).
   * @param {number} part Puzzle part.
   * @param {string} input Puzzle input.
   * @param {boolean} visualization Enable visualization.
   * @returns {number|string} Number of 1 digits multiplied by the number of 2 digits on the layer with fewest 0 digits (part 1) or the image (part 2).
   */
  async solve(part, input, visualization) {
    try {
      this.isSolving = true;

      let imageData = this.parse(input);

      let imageWidth = imageData.length > 20 ? 25 : 2;
      let imageHeight = imageData.length > 20 ? 6 : 2;
      
      if (imageData.length % (imageWidth * imageHeight) != 0)
        throw new Error("Invalid image data size");

      let numberOfLayers = imageData.length / (imageWidth * imageHeight);

      let layers = [];
      for (let i = 0; i < numberOfLayers; i++) {
        layers.push([]);
        for (let y = 0; y < imageHeight; y++)
          layers[layers.length - 1].push(imageData.slice(i * (imageWidth * imageHeight) + y * imageWidth, i * (imageWidth * imageHeight) + y * imageWidth + imageWidth));
      }

      // Check image for corruption
      if (part == 1) {
        let numberOf0InLayers = [];
        let numberOf1InLayers = [];
        let numberOf2InLayers = [];
        for (let layer of layers) {
          numberOf0InLayers.push(layer.reduce((acc, line) => acc + line.reduce((lineAcc, e) => lineAcc + (e == 0 ? 1 : 0), 0), 0));
          numberOf1InLayers.push(layer.reduce((acc, line) => acc + line.reduce((lineAcc, e) => lineAcc + (e == 1 ? 1 : 0), 0), 0));
          numberOf2InLayers.push(layer.reduce((acc, line) => acc + line.reduce((lineAcc, e) => lineAcc + (e == 2 ? 1 : 0), 0), 0));
        }

        let fewestNumberOf0 = Math.min(...numberOf0InLayers);
        if (numberOf0InLayers.filter((e, i) => e == fewestNumberOf0).length > 1)
          throw new Error("More than one layer contains the fewest 0 digits");
        let layerIndex = numberOf0InLayers.indexOf(fewestNumberOf0);

        if (visualization) {
          let visConsole = new Console();
          this.visContainer.append(visConsole.container);
          visConsole.addLine(`Layer ${layerIndex + 1} contains the fewest "0" digits (${numberOf0InLayers[layerIndex]}).`);
          visConsole.addLine(`It contains <span class="highlighted">${numberOf1InLayers[layerIndex]}</span> "1" digit${numberOf1InLayers[layerIndex] == 1 ? "" : "s"} `
            + `and <span class="highlighted">${numberOf2InLayers[layerIndex]}</span> "2" digit${numberOf2InLayers[layerIndex] == 1 ? "" : "s"}.`);
        }

        return numberOf1InLayers[layerIndex] * numberOf2InLayers[layerIndex];
      }

      // Draw image
      else {
        let image = new Array(imageHeight).fill(0).map(e => new Array(imageWidth).fill(0));

        layers.reverse();
        for (let layer of layers) {
          for (let y = 0; y < imageHeight; y++) {
            for (let x = 0; x < imageWidth; x++) {
              if (layer[y][x] != 2)
                image[y][x] = layer[y][x];
            }
          }
        }

        if (visualization) {
          let pixelMap = new PixelMap(imageWidth, imageHeight);
          this.visContainer.append(pixelMap.container);
          pixelMap.palette[whiteColorIndex] = whiteColor;
          pixelMap.draw(image);
        }

        return `\n${image.map(line => line.map(e => e != 0 ? "#" : ".").join("")).join("\n")}\n`;
      }
    }
    
    finally {
      this.isSolving = false;
    }
  }

  /**
   * Stops solving the puzzle.
   */
  async stopSolving() {
    this.isStopping = true;
    while (this.isSolving)
      await(delay(10));
    this.isStopping = false;
  }
}