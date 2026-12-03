import { delay, Console, PixelMap, Vector2D } from "../../utility.mjs";

const mapScale = 3;
const trackColorIndex = 1;
const trackColor = "#00aa00";
const cartColorIndex = 2;
const cartColor = "#ffffff";
const crashColorIndex = 3;
const crashColor = "#ff0000";
const directions = [new Vector2D(0, -1), new Vector2D(1, 0), new Vector2D(0, 1), new Vector2D(-1, 0)];

let trackSegments = {
  "-": [[0, 0, 0], [1, 1, 1], [0, 0, 0]], "|": [[0, 1, 0], [0, 1, 0], [0, 1, 0]],
  "\\-": [[0, 1, 0], [0, 1, 1], [0, 0, 0]], "-\\": [[0, 0, 0], [1, 1, 0], [0, 1, 0]],
  "/-": [[0, 0, 0], [0, 1, 1], [0, 1, 0]], "-/": [[0, 1, 0], [1, 1, 0], [0, 0, 0]],
  " ": [[0, 0, 0], [0, 0, 0], [0, 0, 0]], "+": [[0, 1, 0], [1, 1, 1], [0, 1, 0]]
};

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
   * @returns {{
   * map: number[][],
   * carts: Cart[]
   * }} Map and carts.
   */
  parse(input) {
    let consoleLine = this.solConsole.addLine("Parsing...");

    let map = [];
    let carts = [];
    input.split(/\r?\n/).map((line, y, lines) => {
      if (line.length != lines[0].length && !(y == lines.length - 1 && line.length == 0))
        throw new Error(`Invalid length of line ${y + 1}`);
      if (line.length != 0) {
        if (!/^[\-\|\\\/\+\s><^v]+$/.test(line))
          throw new Error(`Invalid data in line ${y + 1}`);

        for (let i = 0; i < mapScale; i++)
          map.push([]);

        line.split("").forEach((e, x) => {
          let cartX = x * mapScale + Math.floor(mapScale / 2);
          let cartY = y * mapScale + Math.floor(mapScale / 2);

          if (e == ">") {
            carts.push(new Cart(new Vector2D(cartX, cartY), directions.findIndex(e => e.equals(new Vector2D(1, 0)))));
            e = "-";
          }
          else if (e == "<") {
            carts.push(new Cart(new Vector2D(cartX, cartY), directions.findIndex(e => e.equals(new Vector2D(-1, 0)))));
            e = "-";
          }
          else if (e == "^") {
            carts.push(new Cart(new Vector2D(cartX, cartY), directions.findIndex(e => e.equals(new Vector2D(0, -1)))));
            e = "|";
          }
          else if (e == "v") {
            carts.push(new Cart(new Vector2D(cartX, cartY), directions.findIndex(e => e.equals(new Vector2D(0, 1)))));
            e = "|";
          }
          
          let trackSegment;
          if (e == "\\") {
            if (x > 0 && (line[x - 1] == "-" || line[x - 1] == "+" || line[x - 1] == "<" || line[x - 1] == ">"))
              trackSegment = trackSegments["-\\"];
            else
              trackSegment = trackSegments["\\-"];
          }
          else if (e == "/") {
            if (x > 0 && (line[x - 1] == "-" || line[x - 1] == "+" || line[x - 1] == "<" || line[x - 1] == ">"))
              trackSegment = trackSegments["-/"];
            else
              trackSegment = trackSegments["/-"];
          }
          else
            trackSegment = trackSegments[e];

          for (let i = 0; i < mapScale; i++)
            map[y * mapScale + i].push(...trackSegment[i].map(e => e ? trackColorIndex : 0)); 
        });
      }
    });

    consoleLine.innerHTML += " done.";
    return {map, carts};
  }

  /**
   * Finds the location of the first crash (part 1) or the location of the last cart (part 2).
   * @param {number} part Puzzle part.
   * @param {string} input Puzzle input.
   * @param {boolean} visualization Enable visualization.
   * @returns {string} Location of the first crash (part 1) or the location of the last cart (part 2).
   */
  async solve(part, input, visualization) {
    try {
      this.isSolving = true;

      let {map, carts} = this.parse(input);
      let mapWidth = map[0].length;
      let mapHeight = map.length;

      let pixelMap = new PixelMap(mapWidth, mapHeight);
      if (visualization) {
        this.visContainer.append(pixelMap.container);
        pixelMap.palette[trackColorIndex] = trackColor;
        pixelMap.palette[cartColorIndex] = cartColor;
        pixelMap.palette[crashColorIndex] = crashColor;
        pixelMap.draw(map);
      }

      for (let cart of carts)
        pixelMap.drawPixel(cart.position.x, cart.position.y, cartColorIndex);

      while (1) {
        // Sort carts by Y and X
        carts.sort((a, b) => a.position.y > b.position.y ? 1 : (a.position.y < b.position.y ? -1 : a.position.x - b.position.x));

        let crashedCars = new Set();
        for (let cart of carts) {
          if (this.isStopping)
            return;
          if (!crashedCars.has(cart)) {
            // Move the cart
            for (let i = 0; i < mapScale; i++) {
              let newDirectionIndex = [cart.directionIndex, (cart.directionIndex + directions.length - 1) % directions.length, (cart.directionIndex + 1) % directions.length]
                .find(e => map[cart.position.clone().y + directions[e].y][cart.position.clone().x + directions[e].x] != 0);
              if (newDirectionIndex == undefined)
                throw new Error("Cart cannot go further");
              let newPosition = cart.position.clone().add(directions[newDirectionIndex]);

              pixelMap.drawPixel(cart.position.x, cart.position.y, trackColorIndex);
              cart.position = newPosition;
              cart.directionIndex = newDirectionIndex;

              // Check for crash
              if (pixelMap.image[newPosition.y][newPosition.x] == cartColorIndex) {
                pixelMap.drawPixel(newPosition.x, newPosition.y, crashColorIndex);

                if (part == 1)
                  return `${(newPosition.x - Math.floor(mapScale / 2)) / mapScale},${(newPosition.y - Math.floor(mapScale / 2)) / mapScale}`;

                if (visualization)
                  await delay(1);
                pixelMap.drawPixel(newPosition.x, newPosition.y, trackColorIndex);
                carts.filter(e => e.position.equals(newPosition)).forEach(e => crashedCars.add(e));
              }
              else
                pixelMap.drawPixel(newPosition.x, newPosition.y, cartColorIndex);
            }

            // Turn on the intersection
            if (map[cart.position.y][cart.position.x + 1] != 0 && map[cart.position.y + 1][cart.position.x] != 0
                && map[cart.position.y][cart.position.x - 1] != 0 && map[cart.position.y][cart.position.x - 1] != 0) {
              if (cart.nextIntersectionDirection == "left") {
                cart.directionIndex = (cart.directionIndex + directions.length - 1) % directions.length;
                cart.nextIntersectionDirection = "straight";
              }
              else if (cart.nextIntersectionDirection == "straight") {
                cart.nextIntersectionDirection = "right";
              }
              else {
                cart.directionIndex = (cart.directionIndex + 1) % directions.length;
                cart.nextIntersectionDirection = "left";
              }
            }

            if (visualization)
              await delay(1);
          }
        }

        // Remove crashed cars
        carts = carts.filter(e => !crashedCars.has(e));

        if (carts.length == 0)
          throw new Error ("All cars have crashed");
        if (part == 2 && carts.length == 1)
          return `${(carts[0].position.x - Math.floor(mapScale / 2)) / mapScale},${(carts[0].position.y - Math.floor(mapScale / 2)) / mapScale}`;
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

/**
 * Puzzle cart class.
 */
class Cart {
  /**
   * @param {Vector2D} position Position.
   * @param {number} directionIndex Direction index.
   */
  constructor(position, directionIndex) {
    /**
     * Position.
     * @type {Vector2D}
     */
    this.position = position;
    /**
     * Direction index.
     * @type {number}
     */
    this.directionIndex = directionIndex;
    /**
     * Next intersection direction.
     * @type {string}
     */
    this.nextIntersectionDirection = "left";
  }
}