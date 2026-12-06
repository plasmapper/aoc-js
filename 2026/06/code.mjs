import { delay, Console, Vector2D } from "../../utility.mjs";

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
    * @returns {Light[]} Lights.
    */
  parse(input) {
    let consoleLine = this.solConsole.addLine("Parsing...");

    let lights = [];
    
    input.trim().split(/\r?\n/).forEach((line, index) => {
      if (!/^(\d+)\-(\d+)(,\d+)*$/.test(line))
        throw new Error(`Invalid data in line ${index + 1}`);
      let lineNumbers = line.replace("-", ",").split(",").map(e => parseInt(e));

      let light = lights.find(e => e.number == parseInt(lineNumbers[0]));
      if (light == undefined)
        lights.push(light = new Light(lineNumbers[0]));
      
      for (let i = 1; i < lineNumbers.length; i++) {
        let connection = lights.find(e => e.number == lineNumbers[i]);
        if (connection == undefined)
          lights.push(connection = new Light(lineNumbers[i]));
        
        if (light.connections.find(e => e.number == lineNumbers[i]) == undefined) {
          light.connections.push(connection);
          connection.connections.push(light);
        }
      }
    });

    consoleLine.innerHTML += " done.";
    return lights;
  }

  /**
   * Finds the ID of the light which is exactly in the middle of the grid (part 1) or the coordinates of the light with ID 2026 after the finding the correct orientation of the grid (part 2).
   * @param {number} part Puzzle part.
   * @param {string} input Puzzle input.
   * @param {boolean} visualization Enable visualization.
   * @returns {number|string} ID of the light which is exactly in the middle of the grid (part 1) or the coordinates of the light with ID 2026 after the finding the correct orientation of the grid (part 2).
   * @param {number} part Puzzle part.
   */
  async solve(part, input, visualization) {
    try {
      this.isSolving = true;

      let initialLights = this.parse(input);
      let lights = initialLights.slice();

      let visConsole = new Console();
      if (visualization)
        this.visContainer.append(visConsole.container);

      let gridSize = Math.sqrt(lights.length);
      if (!Number.isInteger(gridSize))
        throw new Error("Lights do not form a square grid");
      if (gridSize % 2 == 0)
        throw new Error("Grid side length should be odd");

      let map = new Array(gridSize).fill(0).map(e => new Array(gridSize).fill(undefined));

      let findAndRemoveLight = (lights, numberOfConnections, connections) => {
        let lightIndex = lights.findIndex(e => e.connections.length == numberOfConnections &&
          connections.every(c => e.connections.indexOf(c) >= 0));
        if (lightIndex < 0)
          throw new Error("Solution not found");
        return lights.splice(lightIndex, 1)[0];
      };

      // Find the first corner
      map[0][0] = findAndRemoveLight(lights, 2, []);

      // Find border lights
      for (let x = 1; x < gridSize - 1; x++)
        map[0][x] = findAndRemoveLight(lights, 3, [map[0][x - 1]]);
      map[0][gridSize - 1] = findAndRemoveLight(lights, 2, [map[0][gridSize - 2]]);
      for (let y = 1; y < gridSize - 1; y++)
        map[y][gridSize - 1] = findAndRemoveLight(lights, 3, [map[y - 1][gridSize - 1]]);
      map[gridSize - 1][gridSize - 1] = findAndRemoveLight(lights, 2, [map[gridSize - 2][gridSize - 1]]);
      for (let x = gridSize - 2; x > 0; x--)
        map[gridSize - 1][x] = findAndRemoveLight(lights, 3, [map[gridSize - 1][x + 1]]);
      map[gridSize - 1][0] = findAndRemoveLight(lights, 2, [map[gridSize - 1][1]]);
      for (let y = gridSize - 2; y > 0; y--)
        map[y][0] = findAndRemoveLight(lights, 3, [map[y + 1][0]]);
      if (!map[0][0].connections.indexOf(map[1][0]) < 0)
        throw new Error("Solution not found");

      // Find inner lights
      for (let size = gridSize - 2; size > 0; size -= 2) {
        let start = (gridSize - size) / 2, end = start + size - 1;
        if (size == 1)
          map[start][start] = findAndRemoveLight(lights, 4, [map[start][start - 1], map[start][start + 1], map[start - 1][start], map[start + 1][start]]);
        else {
          for (let x = start; x < end; x++)
            map[start][x] = findAndRemoveLight(lights, 4, [map[start][x - 1], map[start - 1][x]]);
          map[start][end] = findAndRemoveLight(lights, 4, [map[start][end - 1], map[start][end + 1], map[start - 1][end]]);
          for (let y = start + 1; y < end; y++)
            map[y][end] = findAndRemoveLight(lights, 4, [map[y - 1][end], map[y][end + 1]]);
          map[end][end] = findAndRemoveLight(lights, 4, [map[end - 1][end], map[end + 1][end], map[end][end + 1]]);
          for (let x = end - 1; x > start; x--)
            map[end][x] = findAndRemoveLight(lights, 4, [map[end][x + 1], map[end + 1][x]]);
          map[end][start] = findAndRemoveLight(lights, 4, [map[end][start - 1], map[end][start + 1], map[end + 1][start]]);
          for (let y = end - 1; y > start; y--)
            map[y][start] = findAndRemoveLight(lights, 4, [map[y + 1][start], map[y][start - 1]]);
          if (!map[start][start].connections.indexOf(map[start + 1][start]) < 0)
            throw new Error("Solution not found");
        }
      }

      if (part == 1) {
        let centerNumber = map[(gridSize - 1) / 2][(gridSize - 1) / 2].number;
        if (visualization) {
          visConsole.container.style.width = `${gridSize * 2.75}em`;
          visConsole.container.style.height = `${gridSize * 1.25}em`;
          for (let y = 0; y < gridSize; y++) {
            visConsole.addLine(map[y].map(e =>
              `<span style="white-space: pre;"${e.number == centerNumber ? " class='highlighted'" : ""}>${e.number.toString().padStart(4, " ")}</span>`)
              .join(" ")).style.whiteSpace = "nowrap";
          }
        }

        return centerNumber;
      }

      // Assign the light positions
      for (let y = 0; y < gridSize; y++) {
        for (let x = 0; x < gridSize; x++)
          map[y][x].position = new Vector2D(x, y);
      }

      lights = initialLights.slice();

      // Find the first 3 lights
      let light1 = lights.find(e => e.number == 1);
      if (light1 == undefined)
        throw new Error("Light 1 not found");
      let light2 = lights.find(e => e.number == 2);
      if (light2 == undefined)
        throw new Error("Light 2 not found");
      let light3 = lights.find(e => e.number == 3);
      if (light3 == undefined)
        throw new Error("Light 3 not found");

      let light1RequiredPosition = lights.length > 10 ? new Vector2D(47, 30) : new Vector2D(11, 20);
      let light2RequiredPosition = lights.length > 10 ? new Vector2D(29, 59) : new Vector2D(10, 22);
      let light3RequiredPosition = lights.length > 10 ? new Vector2D(56, 35) : new Vector2D(12, 20);
      let lightOfInterestNumber = lights.length > 10 ? 2026 : 7;
      let lightOfInterest = lights.find(e => e.number == lightOfInterestNumber);
      if (lightOfInterest == undefined)
        throw new Error(`Light ${lightOfInterestNumber} not found`);

      if (visualization) {
        visConsole.addLine(`Light 1: X = ${light1.position.x}, Y = ${light1.position.y}.`);
        visConsole.addLine(`Light 2: X = ${light2.position.x}, Y = ${light2.position.y}.`);
        visConsole.addLine(`Light 3: X = ${light3.position.x}, Y = ${light3.position.y}.`);
      }

      // Move the map so that light 1 position matches its required position
      if (!light1.position.equals(light1RequiredPosition)) {
        let move = light1RequiredPosition.clone().subtract(light1.position);
        lights.forEach(e => e.position.add(move));
        if (visualization && move.manhattanLength() != 0) {
          visConsole.addLine();
          visConsole.addLine(`Move the map: X -> ${move.x >= 0 ? "+" : ""}${move.x}, Y -> ${move.y >= 0 ? "+" : ""}${move.y}.`);
          visConsole.addLine(`Light 1: X = ${light1.position.x}, Y = ${light1.position.y}.`);
          visConsole.addLine(`Light 2: X = ${light2.position.x}, Y = ${light2.position.y}.`);
          visConsole.addLine(`Light 3: X = ${light3.position.x}, Y = ${light3.position.y}.`);
        }
      }

      // Rotate the map around light 1 so that light 2 position matches its required position
      if (!light2.position.equals(light2RequiredPosition)) {
        let degrees = 0;
        for (; degrees < 360 && !light2.position.equals(light2RequiredPosition); degrees += 90) {
          lights.forEach(e => e.position =
            new Vector2D(light1.position.x + (light1.position.y - e.position.y), light1.position.y + (e.position.x - light1.position.x)));
        }

        // If rotation is not enough flip across a vertical line passing though light 1 and rotate again
        if (!light2.position.equals(light2RequiredPosition)) {
          lights.forEach(e => e.position.x = light1.position.x - (e.position.x - light1.position.x));

          if (visualization) {
            visConsole.addLine();
            visConsole.addLine(`Flip the map across a vertical line passing through light 1.`);
            visConsole.addLine(`Light 1: X = ${light1.position.x}, Y = ${light1.position.y}.`);
            visConsole.addLine(`Light 2: X = ${light2.position.x}, Y = ${light2.position.y}.`);
            visConsole.addLine(`Light 3: X = ${light3.position.x}, Y = ${light3.position.y}.`);
          }
          
          if (!light2.position.equals(light2RequiredPosition)) {
            let degrees = 0;
            for (; degrees < 360 && !light2.position.equals(light2RequiredPosition); degrees += 90) {
              lights.forEach(e => e.position =
                new Vector2D(light1.position.x + (light1.position.y - e.position.y), light1.position.y + (e.position.x - light1.position.x)));   
            }

            if (!light2.position.equals(light2RequiredPosition))
              throw new Error("Solution not found");
            
            if (visualization) {
              visConsole.addLine();
              visConsole.addLine(`Rotate the map around light 1 ${degrees} degrees clockwise.`);
              visConsole.addLine(`Light 1: X = ${light1.position.x}, Y = ${light1.position.y}.`);
              visConsole.addLine(`Light 2: X = ${light2.position.x}, Y = ${light2.position.y}.`);
              visConsole.addLine(`Light 3: X = ${light3.position.x}, Y = ${light3.position.y}.`);
            }
          }
        }
        else {
          if (visualization) {
            visConsole.addLine();
            visConsole.addLine(`Rotate the map around light 1 ${degrees} degrees clockwise.`);
            visConsole.addLine(`Light 1: X = ${light1.position.x}, Y = ${light1.position.y}.`);
            visConsole.addLine(`Light 2: X = ${light2.position.x}, Y = ${light2.position.y}.`);
            visConsole.addLine(`Light 3: X = ${light3.position.x}, Y = ${light3.position.y}.`);
          }
        }
      }

      // If light 3 position does not match its required position flip across the line between light 1 and 2 
      if (!light3.position.equals(light3RequiredPosition)) {
        if (light1.position.x == light2.position.x) {
          lights.forEach(e => e.position.x = light1.position.x - (e.position.x - light1.position.x));
          if (visualization) {
            visConsole.addLine();
            visConsole.addLine(`Flip the map across a vertical line passing through lights 1 and 2.`);
          }
        }
        else if (light1.position.y == light2.position.y) {
          lights.forEach(e => e.position.y = light1.position.y - (e.position.y - light1.position.y));
          if (visualization) {
            visConsole.addLine();
            visConsole.addLine(`Flip the map across a horizontal line passing through lights 1 and 2.`);
          }
        }

        if (!light3.position.equals(light3RequiredPosition))
          throw new Error("Solution not found");

        if (visualization) {
          visConsole.addLine(`Light 1: X = ${light1.position.x}, Y = ${light1.position.y}.`);
          visConsole.addLine(`Light 2: X = ${light2.position.x}, Y = ${light2.position.y}.`);
          visConsole.addLine(`Light 3: X = ${light3.position.x}, Y = ${light3.position.y}.`);
        }
      }

      if (visualization) {
        visConsole.addLine();
        visConsole.addLine(`Light ${lightOfInterestNumber}: X = ${lightOfInterest.position.x}, Y = ${lightOfInterest.position.y}.`)
          .classList.add("highlighted");
      }

      return `${lightOfInterest.position.x},${lightOfInterest.position.y}`;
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
 * Puzzle light class.
 */
class Light {
  /**
   * @param {number} number Number.
   */
  constructor(number) {
    /**
     * Name.
     * @type {number}
     */
    this.number = number;
    /**
     * Connections.
     * @type {Light[]}
     */
    this.connections = [];
    /**
     * Position.
     * @type {Vector2D}
     */
    this.position;
  }
}