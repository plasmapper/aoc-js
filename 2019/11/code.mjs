import { delay, Console, PixelMap, Vector2D } from "../../utility.mjs";
import { Intcode, IntcodeState } from "../intcode.mjs";

const whiteColorIndex = 1;
const whiteColor = "#ffffff";
const robotColorIndex = 2;
const robotColor = "#ffff00";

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
   * @returns {Intcode} Intcode.
   */
  parse(input) {
    let consoleLine = this.solConsole.addLine("Parsing...");

    let memory = input.trim().split(",").map(e => {
      if (isNaN(e))
        throw new Error("Invalid input data");
      return parseInt(e);
    });

    consoleLine.innerHTML += " done.";
    return new Intcode(memory);
  }

  /**
   * Finds the number of panels the robot paints at least once (part 1) or the registration identifier (part 2).
   * @param {number} part Puzzle part.
   * @param {string} input Puzzle input.
   * @param {boolean} visualization Enable visualization.
   * @returns {number|string} Number of panels the robot paints at least once (part 1) or the registration identifier (part 2).
   */
  async solve(part, input, visualization) {
    try {
      this.isSolving = true;

      let intcode = this.parse(input);

      let paintedPanels = new Map();
      if (part == 2)
        paintedPanels.set("0,0", 1);
      let robotPosition = new Vector2D(0, 0);
      let path = [robotPosition.clone()];
      let paintOperations = [];
      let directions = [new Vector2D(0, -1), new Vector2D(1, 0), new Vector2D(0, 1), new Vector2D(-1, 0)];
      let robotDirectionIndex = 0;

      // Execute the painting program
      intcode.pausePredicate = () => intcode.output.length == 2;
      while (intcode.state != IntcodeState.HALTED) {
        let positionAsString = `${robotPosition.x},${robotPosition.y}`;
        let color = paintedPanels.get(positionAsString);
        if (color == undefined)
          color = 0;
        intcode.input.push(color);
        intcode.run();

        if (intcode.state != IntcodeState.HALTED) {
          if (intcode.output.length != 2 || (intcode.output[0] != 0 && intcode.output[0] != 1) || (intcode.output[1] != 0 && intcode.output[1] != 1))
            throw new Error("Invalid program output");

          let newColor = intcode.output[0];
          paintedPanels.set(positionAsString, newColor);
          paintOperations.push(newColor);
          robotDirectionIndex = (robotDirectionIndex + directions.length + (intcode.output[1] == 0 ? -1 : 1)) % directions.length;
          robotPosition.add(directions[robotDirectionIndex]);
          path.push(robotPosition.clone());
          intcode.output = [];
        }
      }

      let pixelMap;
      // Draw the result
      if (visualization || part == 2) {
        let topLeftCorner = new Vector2D(Math.min(...path.map(e => e.x)), Math.min(...path.map(e => e.y)));
        let bottomRightCorner = new Vector2D(Math.max(...path.map(e => e.x)), Math.max(...path.map(e => e.y)));
        let mapWidth = bottomRightCorner.x - topLeftCorner.x + 1;
        let mapHeight = bottomRightCorner.y - topLeftCorner.y + 1;

        pixelMap = new PixelMap(mapWidth, mapHeight);
        let solConsoleLine;
        if (visualization) {
          let solConsole = this.solConsole;
          solConsole.addLine(`Number of steps: ${paintOperations.length}.`);
          solConsoleLine = solConsole.addLine();

          this.visContainer.append(pixelMap.container);
          pixelMap.palette[robotColorIndex] = robotColor;
          pixelMap.palette[whiteColorIndex] = whiteColor;
        }

        path.forEach(e => e.subtract(topLeftCorner));
        robotPosition = path[0];

        for (let i = 0; i < paintOperations.length; i++) {
          if (this.isStopping)
            return;

          pixelMap.drawPixel(robotPosition.x, robotPosition.y, paintOperations[i]);
          if (i < paintOperations.length - 1) {
            robotPosition = path[i + 1];
            pixelMap.drawPixel(robotPosition.x, robotPosition.y, robotColorIndex);
          }

          if (visualization) {
            solConsoleLine.innerHTML = `Step: ${i + 1}.`;
            await delay(1);
          }
        }
      }

      if (part == 1)
        return paintedPanels.size;
      else
        return `\n${pixelMap.image.map(line => line.map(e => e != 0 ? "#" : ".").join("")).join("\n")}\n`;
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