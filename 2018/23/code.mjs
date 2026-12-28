import { delay, Console, Vector3D, Range, PriorityQueue } from "../../utility.mjs";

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
   * @returns {Nanobot[]} Nanobots.
   */
  parse(input) {
    let consoleLine = this.solConsole.addLine("Parsing...");

    let nanobots = input.trim().split(/\r?\n/).map((line, index) => {
      let match;
      if ((match = line.match(/^pos=<(-?\d+),(-?\d+),(-?\d+)>, r=(\d+)$/)) == null)
        throw new Error(`Invalid data in line ${index + 1}`);
      return new Nanobot(new Vector3D(parseInt(match[1]), parseInt(match[2]), parseInt(match[3])), parseInt(match[4]));
    });

    consoleLine.innerHTML += " done.";
    return nanobots;
  }

  /**
   * Finds the number of nanobots in the range of the nanobot with the largest signal radius (part 1) or the minimum sum of the coordinates of the point in range of the largest number of nanobots (part 2).
   * @param {number} part Puzzle part.
   * @param {string} input Puzzle input.
   * @param {boolean} visualization Enable visualization.
   * @returns {number} Number of nanobots in the range of the nanobot with the largest signal radius (part 1) or the minimum sum of the coordinates of the point in range of the largest number of nanobots (part 2).
   */
  async solve(part, input, visualization) {
    try {
      this.isSolving = true;

      let nanobots = this.parse(input);

      let visConsole = new Console();
      if (visualization)
        this.visContainer.append(visConsole.container);

      if (part == 1) {
        // Sort nanobots by range
        nanobots.sort((a, b) => b.signalRadius - a.signalRadius);
        // Find nanobots in the range of the strongest one
        let nanobotsInRangeOfTheStrongestOne = nanobots.filter(e => e.position.clone().subtract(nanobots[0].position).manhattanLength() <= nanobots[0].signalRadius);

        if (visualization) {
          visConsole.addLine(`The strongest nanobot:`);
          visConsole.addLine(`  pos=<${nanobots[0].position.x},${nanobots[0].position.y},${nanobots[0].position.z}>`);
          visConsole.addLine(`  r=${nanobots[0].signalRadius}`);
          visConsole.addLine();
          visConsole.addLine(`Nanobots in its range:`);
          for (let nanobot of nanobotsInRangeOfTheStrongestOne) {
            visConsole.addLine(`  pos=<${nanobot.position.x},${nanobot.position.y},${nanobot.position.z}>`);
          }
        }

        return nanobotsInRangeOfTheStrongestOne.length;
      }

      else {
        // Find all nanobots with intersecting ranges for all nanobots
        for (let n1 of nanobots) {
          for (let n2 of nanobots) {
            if (n2 != n1 && n2.position.clone().subtract(n1.position).manhattanLength() <= n1.signalRadius + n2.signalRadius)
              n1.nanobotsWithIntersectingRanges.push(n2);
          }
        }

        let intersection = new Intersection();
        intersection.nextPossibleNanobots = nanobots;
        // Use priority queue to prioritize intersections with max (number of nanobots + number of possible nanobots)
        let intersectionQueue = new PriorityQueue();
        intersectionQueue.enqueue(intersection, -intersection.maxPossibleNumberOfNanobots());

        // Find intersections with max number of nanobots
        let resultIntersections = [];
        let resultIntersectionPriority, lastIntersectionPriority;

        while (intersectionQueue.getSize() && (resultIntersectionPriority == undefined || lastIntersectionPriority == resultIntersectionPriority)) {
          let intersection = intersectionQueue.dequeue();
          lastIntersectionPriority = -intersection.maxPossibleNumberOfNanobots();

          if (intersection.nextPossibleNanobots.length > 0) {
            let newIntersections = [];
            let newIntersection = intersection.addNextNanobot();
            if (newIntersection != null)
              newIntersections.push(newIntersection);
            intersection.nextPossibleNanobots = intersection.nextPossibleNanobots.slice(1);
            newIntersections.push(intersection);

            for (let newIntersection of newIntersections) {
              let newIntersectionPriority = -newIntersection.maxPossibleNumberOfNanobots();
              intersectionQueue.enqueue(newIntersection, newIntersectionPriority);
            }
          }
          else {
            if (resultIntersectionPriority == undefined || lastIntersectionPriority == resultIntersectionPriority) {
              resultIntersectionPriority = lastIntersectionPriority;
              resultIntersections.push(intersection);
            }
          }
        }

        resultIntersections.sort((a, b) => a.manhattanDistanceToOrigin() - b.manhattanDistanceToOrigin());

        if (visualization) {
          visConsole.addLine(`Manhattan distance from the coordinate in range of the largest number of nanobots (<span class="highlighted">${resultIntersections[0].nanobots.length}</span>) `
            + `and closest to 0,0,0: <span class="strongly-highlighted">${resultIntersections[0].manhattanDistanceToOrigin()}</span>.`);
        }

        return resultIntersections[0].manhattanDistanceToOrigin();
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
 * Puzzle nanobot class.
 */
class Nanobot {
  /**
   * @param {Vector3D} position Position.
   * @param {number} signalRadius Signal radius.
   */
  constructor(position, signalRadius) {
    /**
     * Position.
     * @type {Vector3D}
     */
    this.position = position;
    /**
     * Signal radius.
     * @type {number}
     */
    this.signalRadius = signalRadius;
    /**
     * Coordinate ranges [x+y+z range, -x+y+z range, x-y+z range, x+y-z range].
     * @type {Range[]}
     */
    this.coordinateRanges = [
      new Range( position.x + position.y + position.z - signalRadius,  position.x + position.y + position.z + signalRadius),
      new Range(-position.x + position.y + position.z - signalRadius, -position.x + position.y + position.z + signalRadius),
      new Range( position.x - position.y + position.z - signalRadius,  position.x - position.y + position.z + signalRadius),
      new Range( position.x + position.y - position.z - signalRadius,  position.x + position.y - position.z + signalRadius)
    ];
    /**
     * Nanobots with intersecting ranges.
     * @type {Nanobot[]}
     */
    this.nanobotsWithIntersectingRanges = [];
  }
}

/**
 * Puzzle intersection class.
 */
class Intersection {
  constructor() {
    /**
     * Nanobots.
     * @type {Nanobot[]}
     */
    this.nanobots = [];
    /**
     * Coordinate ranges [x+y+z range, -x+y+z range, x-y+z range, x+y-z range].
     * @type {Range[]}
     */
    this.coordinateRanges = new Array(4).fill(new Range(Number.MIN_SAFE_INTEGER, Number.MAX_SAFE_INTEGER));
    /**
     * Next possible nanobots.
     * @type {Nanobot[]}
     */
    this.nextPossibleNanobots = [];
  }

  /**
   * Adds the next nanobot to the intersection.
   * @returns {Intersection} New intersection (null if adding a nanobot results in an empty intersection).
   */
  addNextNanobot() {
    let nanobot = this.nextPossibleNanobots[0];
    let newCoordinateRanges = this.coordinateRanges.map((e, i) => e.overlap(nanobot.coordinateRanges[i])[1]);
    if (newCoordinateRanges.some(e => e == null))
      return null;
    // x+y+z range should be consistent with -x+y+z, x-y+z and x+y-z ranges
    if (newCoordinateRanges[1].from + newCoordinateRanges[2].from + newCoordinateRanges[3].from > newCoordinateRanges[0].to)
      return null;
    if (newCoordinateRanges[1].to + newCoordinateRanges[2].to + newCoordinateRanges[3].to < newCoordinateRanges[0].from)
      return null;
    let newIntersection = new Intersection();
    newIntersection.nanobots = this.nanobots.slice();
    newIntersection.nanobots.push(nanobot);
    newIntersection.coordinateRanges = newCoordinateRanges;
    newIntersection.nextPossibleNanobots = this.nextPossibleNanobots.filter(e => e != nanobot && nanobot.nanobotsWithIntersectingRanges.indexOf(e) >= 0);
    return newIntersection;
  }

  /**
   * Calculates the max possible number of nanobots.
   * @returns {number} Max possible number of nanobots.
   */
  maxPossibleNumberOfNanobots() {
    return this.nanobots.length + this.nextPossibleNanobots.length;
  }

  /**
   * Calculates the shortest manhattan distance to origin.
   * @returns {number} Distance.
   */
  manhattanDistanceToOrigin() {
    let origin = new Vector3D(0, 0, 0);
    // Min distance that intersects with all ranges
    let distance = Math.max(0, ...this.coordinateRanges.map(e => [e.from, -e.to]).flat());
    while (1) {
      let nanobot = new Nanobot(origin, distance);
      let newCoordinateRanges = this.coordinateRanges.map((e, i) => e.overlap(nanobot.coordinateRanges[i])[1]);
      if (newCoordinateRanges[1].from + newCoordinateRanges[2].from + newCoordinateRanges[3].from <= newCoordinateRanges[0].to
          && newCoordinateRanges[1].to + newCoordinateRanges[2].to + newCoordinateRanges[3].to >= newCoordinateRanges[0].from) {
        return distance;
      }
      distance++;
    }
  }
}