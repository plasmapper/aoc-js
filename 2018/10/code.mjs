import { delay, Console, PixelMap, Vector2D } from "../../utility.mjs";

const pointColorIndex = 1;
const pointColor = "#ffffff";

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
   * @returns {Point[]} Points.
   */
  parse(input) {
    let consoleLine = this.solConsole.addLine("Parsing...");

    let points = input.trim().split(/\r?\n/).map((line, index) => {
      let match;
      if ((match = line.match(/^position=<\s*(-?\d+),\s*(-?\d+)> velocity=<\s*(-?\d+),\s*(-?\d+)>$/)) == null)
        throw new Error(`Invalid data in line ${index + 1}`);
      return new Point(new Vector2D(parseInt(match[1]), parseInt(match[2])), new Vector2D(parseInt(match[3]), parseInt(match[4])));
    });

    consoleLine.innerHTML += " done.";
    return points;
  }

  /**
   * Visualizes the message and finds the number of seconds required for the message to appear.
   * @param {number} part Puzzle part.
   * @param {string} input Puzzle input.
   * @param {boolean} visualization Enable visualization.
   * @returns {number} The number of seconds required for the message to appear.
   */
  async solve(part, input, visualization) {
    try {
      this.isSolving = true;

      let points = this.parse(input);

      // Calculate how many points do not have a neighbor
      let calculateNumberOfDisconnectedPoints = (points) =>
        points.reduce((acc, p1) => acc + (points.some(p2 => p1 != p2 && p1.position.clone().subtract(p2.position).manhattanLength() <= 2) ? 0 : 1), 0);
      
      // Move points until all points have a neighbor
      let numberOfDisconnectedPoints = calculateNumberOfDisconnectedPoints(points);
      let numberOfSeconds = 0;
      for (; numberOfDisconnectedPoints > 0; numberOfSeconds++) {
        for (let point of points)
          point.position.add(point.velocity);
        
        // Only check for neighbors if the mean distance is already rather small
        let meanDistanceFromPoint0ToOthers = points.reduce((acc, e) => acc + e.position.clone().subtract(points[0].position).manhattanLength(), 0) / points.length;
        if (meanDistanceFromPoint0ToOthers < points.length)
          numberOfDisconnectedPoints = calculateNumberOfDisconnectedPoints(points);;
      }

      if (visualization) {
        let topLeftCorner = new Vector2D(Math.min(...points.map(e => e.position.x)), Math.min(...points.map(e => e.position.y)));
        let bottomRightCorner = new Vector2D(Math.max(...points.map(e => e.position.x)), Math.max(...points.map(e => e.position.y)));
        let mapWidth = bottomRightCorner.x - topLeftCorner.x + 1;
        let mapHeight = bottomRightCorner.y - topLeftCorner.y + 1;

        let pixelMap = new PixelMap(mapWidth, mapHeight);
        this.visContainer.append(pixelMap.container);
        pixelMap.palette[pointColorIndex] = pointColor;

        for (let point of points)
          pixelMap.drawPixel(point.position.x - topLeftCorner.x, point.position.y - topLeftCorner.y, pointColorIndex);
      }

      return numberOfSeconds;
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
 * Puzzle point class.
 */
class Point {
  /**
   * @param {Vector2D} position Position.
   * @param {Vector2D} velocity Velocity.
   */
  constructor(position, velocity) {
    /**
     * Position.
     * @type {Vector2D}
     */
    this.position = position;
    /**
     * Velocity.
     * @type {Vector2D}
     */
    this.velocity = velocity;
  }
}