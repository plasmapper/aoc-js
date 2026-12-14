import { delay, Console, PixelMap, Vector2D, PriorityQueue } from "../../utility.mjs";

const crystalColorIndex = 1;
const crystalColor = "#999999";
const robotColorIndex = 2;
const robotColor = "#ffffff";
const shelterColorIndex = 3;
const shelterColor = "#ffff00";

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
   * @returns {RegionMap[]} Region maps.
   */
  parse(input) {
    let consoleLine = this.solConsole.addLine("Parsing...");

    let maps = input.trimEnd().split(/\r?\n\r?\n/).map((block, blockIndex) => {
      let image = [];
      let robots = []
      let shelters = []
      block.split(/\r?\n/).forEach((line, lineIndex, lines) => {
        let imageLine = [];
        if (line.length != lines[0].length)
          throw new Error(`Invalid length of block ${blockIndex + 1} line ${lineIndex + 1}`);
        for (let x = 0; x < line.length; x++) {
          if (line[x] == ".")
            imageLine.push(0);
          else if (line[x] == "#") {
            imageLine.push(crystalColorIndex);
          }
          else if (line[x] == "@") {
            robots.push(new Vector2D(x, lineIndex));
            imageLine.push(0);
          }
          else if (line[x] == "S") {
            shelters.push(new Vector2D(x, lineIndex));
            imageLine.push(0);
          }
          else
            throw new Error(`Invalid data in block ${blockIndex + 1} line ${lineIndex + 1}`);
        }
        image.push(imageLine);
      })
      return new RegionMap(image, robots, shelters);
    });

    consoleLine.innerHTML += " done.";
    return maps;
  }

  /**
   * Finds the product of the sums of numbers of personal instructions (part 1) or the numbers of broadcast instructions (part 2) for robots to get to shelters simultaneously.
   * @param {number} part Puzzle part.
   * @param {string} input Puzzle input.
   * @param {boolean} visualization Enable visualization.
   * @returns {number} Product of the sums of numbers of personal instructions (part 1) or the numbers of broadcast instructions (part 2) for robots to get to shelters simultaneously.
   */
  async solve(part, input, visualization) {
    try {
      this.isSolving = true;

      let maps = this.parse(input);

      let directions = [new Vector2D(0, -1), new Vector2D(1, 0), new Vector2D(0, 1), new Vector2D(-1, 0)];

      let result = 1;
      for (let map of maps) {
        let pixelMap = new PixelMap(map.width, map.height);
        if (visualization) {
          this.visContainer.append(pixelMap.container);
          pixelMap.palette[crystalColorIndex] = crystalColor;
          pixelMap.palette[robotColorIndex] = robotColor;
          pixelMap.palette[shelterColorIndex] = shelterColor;
          pixelMap.draw(map.image);
          map.robots.forEach(e => pixelMap.drawPixel(e.x, e.y, robotColorIndex));
          map.shelters.forEach(e => pixelMap.drawPixel(e.x, e.y, shelterColorIndex));
        }

        // Create a distance to shelter map for every empty tile
        let distanceMap = map.image.map((line, y) => line.map((tile, x) => -1));
        for (let shelter of map.shelters) {
          for (let positions = [shelter], distance = 0; positions.length; distance++) {
            positions.forEach(e => distanceMap[e.y][e.x] = distance);
            positions = positions.map(p => directions.map(d => p.clone().add(d)).filter(e => map.image[e.y][e.x] != crystalColorIndex)).flat().filter(e => distanceMap[e.y][e.x] < 0);
          }
        }

        let numberOfStepsToShelter = 0;
        // Calculate the total number or steps to shelter for all robots
        if (part == 1) {
          numberOfStepsToShelter = map.robots.reduce((acc, e) => acc + distanceMap[e.y][e.x], 0);

          if (visualization) {
            for (let robot of map.robots) {
              while (distanceMap[robot.y][robot.x] != 0) {
                if (this.isStopping)
                  return;

                pixelMap.drawPixel(robot.x, robot.y, 0);
                robot = directions.map(e => robot.clone().add(e)).filter(e => distanceMap[e.y][e.x] == distanceMap[robot.y][robot.x] - 1)[0];
                pixelMap.drawPixel(robot.x, robot.y, robotColorIndex);

                await(delay(10));
              }
            }
          }
        }

        else {
          // Use priority queue to prioritize states with min maxDistance (max distance from the robot to the shelter) + number of instructions (to get to the state)
          let stateQueue = new PriorityQueue();
          stateQueue.enqueue(new State(map.robots, null, 0), map.robots.reduce((acc, e) => Math.max(acc, distanceMap[e.y][e.x]), 0));
          // Use state map to keep track of known states and the (maxDistance + number of instructions) for that state
          let stateMap = new Map();
          stateMap.set(map.robots.map(e => `${e.x},${e.y}`).join(","), map.robots.reduce((acc, e) => Math.max(acc, distanceMap[e.y][e.x]), 0));

          let resultState;
          for (let i = 0; stateQueue.getSize() && resultState == undefined; i++) {
            // Dequeue state
            let state = stateQueue.dequeue();
            for (let direction of directions) {
              // Create a new state for every possible movement direction
              let newState = new State(state.robots.map(e => e.clone().add(direction)).map((e, i) => map.image[e.y][e.x] == 0 ? e : state.robots[i]),
                state, state.numberOfSteps + 1);
              let newStateString = newState.robots.map(e => `${e.x},${e.y}`).join(",");
              let maxDistance = newState.robots.reduce((acc, e) => Math.max(acc, distanceMap[e.y][e.x]), 0);

              let stateMapEntryValue = stateMap.get(newStateString);
              if (stateMapEntryValue == undefined || stateMapEntryValue > maxDistance + newState.numberOfSteps) {
                stateMap.set(newStateString, maxDistance + newState.numberOfSteps);
                if (maxDistance == 0)
                  resultState = newState;
                stateQueue.enqueue(newState, maxDistance + newState.numberOfSteps);
              }
            }
          }

          if (resultState == undefined)
            throw new Error("Solution not found");

          if (visualization) {
            let states = [];
            for (let state = resultState; state != null; states.push(state), state = state.previousState);
            states.reverse();

            for (let state of states) {
              if (this.isStopping)
                return;

              for (let i = 0; i < map.robots.length; i++) {
                pixelMap.drawPixel(map.robots[i].x, map.robots[i].y, map.shelters.find(e => e.equals(map.robots[i])) != undefined ? shelterColorIndex : 0);
                pixelMap.drawPixel(state.robots[i].x, state.robots[i].y, robotColorIndex);
              }
              map.robots = state.robots;
              
              await(delay(10));
            }
          }

          numberOfStepsToShelter = resultState.numberOfSteps;
        }

        result *= numberOfStepsToShelter;
      }
      return result;  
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
 * Puzzle region map class.
 */
class RegionMap {
  /**
   * @param {number[][]} image Image.
   * @param {Vector2D} robots Robots.
   * @param {Vector2D} shelters Shelters.
   */
  constructor(image, robots, shelters) {
    /**
     * Image.
     * @type {number[][]}
     */
    this.image = image;
    /**
     * Width.
     * @type {number}
     */
    this.width = image[0].length;
    /**
     * Height.
     * @type {number}
     */
    this.height = image.length;    
    /**
     * Robots.
     * @type {Vector2D[]}
     */
    this.robots = robots;
    /**
     * Robots.
     * @type {Vector2D[]}
     */
    this.shelters = shelters;
  }
}

/**
 * Puzzle state class.
 */
class State {
  /**
   * @param {Vector2D[]} robots Robot.
   * @param {State} previousState Previous state.
   * @param {number} numberOfSteps Number of steps required to reach this state.
   */
  constructor(robots, previousState, numberOfSteps) {
    /**
     * Robots.
     * @type {Vector2D[]}
     */
    this.robots = robots;
    /**
     * Previous state.
     * @type {State}
     */
    this.previousState = previousState;
    /**
     * Number of steps required to reach this state.
     * @type {number}
     */
    this.numberOfSteps = numberOfSteps;
  }
}