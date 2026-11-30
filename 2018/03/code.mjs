import { delay, Console, PixelMap, Range2D } from "../../utility.mjs";

const claimColorIndex = 1;
const claimColor = "#999999";
const multipleClaimColorIndex = 2;
const multipleClaimColor = "#00aa00";
const claimThatDoesNotOverlapColorIndex = 3;
const claimThatDoesNotOverlapColor = "#ffff00";

export default class {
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
   * @returns {Range2D[]} Claims.
   */
  parse(input) {
    let consoleLine = this.solConsole.addLine("Parsing...");

    let claims = input.trim().split(/\r?\n/).map((line, index) => {
      let match = line.match(/^#(\d+) @ (\d+),(\d+): (\d+)x(\d+)$/);
      if (match == null || parseInt(match[4]) == 0 || parseInt(match[5]) == 0)
        throw new Error(`Invalid data in line ${index + 1}`);
      if (parseInt(match[1]) != index + 1)
        throw new Error(`Invalid claim ID in line ${index + 1}`);
      return new Range2D(parseInt(match[2]), parseInt(match[2]) + parseInt(match[4]) - 1, parseInt(match[3]), parseInt(match[3]) + parseInt(match[5]) - 1);
    });

    consoleLine.innerHTML += " done.";
    return claims;
  }

  /**
   * Finds the area of fabric within two or more claims (part 1) or the ID of the claim that doesn't overlap (part 2).
   * @param {number} part Puzzle part.
   * @param {string} input Puzzle input.
   * @param {boolean} visualization Enable visualization.
   * @returns {number} Area of fabric within two or more claims (part 1) or the ID of the claim that doesn't overlap (part 2).
   */
  async solve(part, input, visualization) {
    try {
      this.isSolving = true;

      let claims = this.parse(input);
      let mapWidth = claims.reduce((acc, e) => Math.max(acc, e.x.to), 0) + 2;
      let mapHeight = claims.reduce((acc, e) => Math.max(acc, e.y.to), 0) + 2;
      
      let pixelMap = new PixelMap(mapWidth, mapHeight);
      if (visualization) {
        this.visContainer.append(pixelMap.container);
        pixelMap.palette[claimColorIndex] = claimColor;
        pixelMap.palette[multipleClaimColorIndex] = multipleClaimColor;
        pixelMap.palette[claimThatDoesNotOverlapColorIndex] = claimThatDoesNotOverlapColor;
      }
      
      // Find overlaps
      let areaWithinMultipleClaims = 0;
      for (let claimIndex = 0; claimIndex < claims.length; claimIndex++) {
        let claim = claims[claimIndex];
        for (let x = claim.x.from; x <= claim.x.to; x++) {
          for (let y = claim.y.from; y <= claim.y.to; y++) {
            if (pixelMap.image[y][x] == 0)
              pixelMap.drawPixel(x, y, claimColorIndex);
            else if (pixelMap.image[y][x] == claimColorIndex) {
              areaWithinMultipleClaims++;
              pixelMap.drawPixel(x, y, multipleClaimColorIndex);
            }
          }
        }
      }

      if (part == 1)
        return areaWithinMultipleClaims;

      // Find the the ID of the claim that does not overlap
      let indexOfTheClaimThatDoesNotOverlap = -1;
      for (let claimIndex1 = 0; claimIndex1 < claims.length; claimIndex1++) {
        let claimOverlaps = false;
        for (let claimIndex2 = 0; claimIndex2 < claims.length && !claimOverlaps; claimIndex2++) {
          if (claimIndex1 != claimIndex2 && claims[claimIndex1].x.overlap(claims[claimIndex2].x)[1] != null && claims[claimIndex1].y.overlap(claims[claimIndex2].y)[1] != null)
            claimOverlaps = true;
        }
        if (!claimOverlaps)
          indexOfTheClaimThatDoesNotOverlap = claimIndex1;
      }

      if (indexOfTheClaimThatDoesNotOverlap < 0)
        throw new Error("Solution not found");

      let claim = claims[indexOfTheClaimThatDoesNotOverlap];
      if (visualization) {
        for (let x = claim.x.from; x <= claim.x.to; x++) {
          for (let y = claim.y.from; y <= claim.y.to; y++)
            pixelMap.drawPixel(x, y, claimThatDoesNotOverlapColorIndex);
        }
      }

      return indexOfTheClaimThatDoesNotOverlap + 1;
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