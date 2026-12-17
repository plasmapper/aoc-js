import { delay, Console, PixelMap, Vector2D } from "../../utility.mjs";

const wallColorIndex = 1;
const wallColor = "#999999";
const pathColorIndex = 2;
const pathColor = "#ffffff";
const roomHighlightColorIndex = 3;
const roomHighlightColor = "#ffff00";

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
   * @returns {RouteNode} Start route node.
   */
  parse(input) {
    let consoleLine = this.solConsole.addLine("Parsing...");

    input = input.trim();
    if (input[0] != "^" && input[input.length - 1] != "$")
      throw new Error("Invalid input data");

    let parseSequence = routeString => {
      let routeNode = new RouteNode();

      if (/^[^\(\)\|]*$/.test(routeString)) {
        routeNode.directions = routeString.split("").map(e => {
          if (e == "W")
            return new Vector2D(-1, 0);
          else if (e == "E")
            return new Vector2D(1, 0);
          else if (e == "N")
            return new Vector2D(0, -1);
          else if (e == "S")
            return new Vector2D(0, 1);
          else
            throw new Error("Invalid input data");
        });        
      }
      else {
        routeNode.type = "+";
        let bracketLevel = 0;
        let subNodeStartIndex = 0;

        for (let i = 0; i < routeString.length; i++) {
          if (routeString[i] == "(") {
            if (bracketLevel == 0 && i > subNodeStartIndex) {
              routeNode.children.push(parseSequence(routeString.substring(subNodeStartIndex, i)));
              subNodeStartIndex = i;
            }
            bracketLevel++;
          }
          if (routeString[i] == ")") {
            bracketLevel--;
            if (bracketLevel == 0) {
              routeNode.children.push(parseBranches(routeString.substring(subNodeStartIndex + 1, i)));
              subNodeStartIndex = i + 1;
            }
            if (bracketLevel < 0)
              throw new Error("Invalid input data");
          }
          if (i == routeString.length - 1 && i >= subNodeStartIndex)
            routeNode.children.push(parseSequence(routeString.substring(subNodeStartIndex, i + 1)));
        }

        if (bracketLevel != 0)
          throw new Error("Invalid input data");
      }
      return routeNode;
    };

    let parseBranches = routeString => {
      let routeNode = new RouteNode();
      routeNode.type = "|";
      let bracketLevel = 0;
      let subNodeStartIndex = 0;

      for (let i = 0; i < routeString.length; i++) {
        if (routeString[i] == "(")
          bracketLevel++;
        if (routeString[i] == ")") {
          bracketLevel--;
          if (bracketLevel < 0)
            throw new Error("Invalid input data");
        }
        if (routeString[i] == "|" && bracketLevel == 0) {
          routeNode.children.push(parseSequence(routeString.substring(subNodeStartIndex, i)));
          subNodeStartIndex = i + 1;
        }
        if (i == routeString.length - 1)
          routeNode.children.push(parseSequence(routeString.substring(subNodeStartIndex, i + 1)));
      }

      if (bracketLevel != 0)
        throw new Error("Invalid input data");

      return routeNode;
    };

    let startRouteNode = parseSequence(input.substring(1, input.length - 1));

    consoleLine.innerHTML += " done.";
    return startRouteNode;
  }

  /**
   * Finds the number of doors that must be passed to reach the furthest room (part 1) or the number of rooms that are at least 1000 doors aways from current location (part 2).
   * @param {number} part Puzzle part.
   * @param {string} input Puzzle input.
   * @param {boolean} visualization Enable visualization.
   * @returns {number} Number of doors that must be passed to reach the furthest room (part 1) or the number of rooms that are at least 1000 doors aways from current location (part 2).
   */
  async solve(part, input, visualization) {
    try {
      this.isSolving = true;

      let startRouteNode = this.parse(input);

      // Find all possible rooms and doors
      let allLocations = [new Vector2D(0, 0)];
      let allLocationsSet = new Set();
      allLocationsSet.add(`${allLocations[0].x},${allLocations[0].y}`)
      startRouteNode.findAllLocations(allLocations, allLocationsSet, allLocations);

      // Draw a map
      let maxLocation = allLocations.reduce((acc, e) => new Vector2D(Math.max(acc.x, e.x), Math.max(acc.y, e.y)), allLocations[0]);
      let minLocation = allLocations.reduce((acc, e) => new Vector2D(Math.min(acc.x, e.x), Math.min(acc.y, e.y)), allLocations[0]);
      let mapWidth = maxLocation.x - minLocation.x + 3;
      let mapHeight = maxLocation.y - minLocation.y + 3;
      let map = new Array(mapHeight).fill(0).map(e => new Array(mapWidth).fill(wallColorIndex));
      for (let location of allLocations) 
        map[location.y - minLocation.y + 1][location.x - minLocation.x + 1] = 0;

      // Create a distance map and find the largest distance
      let distanceMap = map.map(line => line.map(e => -1));
      let directions = [new Vector2D(0, -1), new Vector2D(1, 0), new Vector2D(0, 1), new Vector2D(-1, 0)];
      let distance = 0;
      let furthestLocations;
      for (let locations = [new Vector2D(-minLocation.x + 1, -minLocation.y + 1)]; locations.length; distance++) {
        locations.forEach(e => distanceMap[e.y][e.x] = distance);
        furthestLocations = locations;
        locations = locations.map(p => directions.map(d => p.clone().add(d)).filter(e => map[e.y][e.x] != wallColorIndex)).flat().filter(e => distanceMap[e.y][e.x] < 0);
      }
      
      let pixelMap = new PixelMap(mapWidth, mapHeight);
      if (visualization) {
        this.visContainer.append(pixelMap.container);
        pixelMap.palette[wallColorIndex] = wallColor;
        pixelMap.palette[pathColorIndex] = pathColor;
        pixelMap.palette[roomHighlightColorIndex] = roomHighlightColor;
        pixelMap.draw(map);
        pixelMap.drawPixel(-minLocation.x + 1, -minLocation.y + 1, roomHighlightColorIndex);
      }

      if (part == 1) {
        // Calculated distance includes doors and rooms so the number of doors in the path is distance / 2
        let maxNumberOfDoors = distanceMap[furthestLocations[0].y][furthestLocations[0].x] / 2;

        if (visualization) {
          pixelMap.drawPixel(furthestLocations[0].x, furthestLocations[0].y, roomHighlightColorIndex);
          let visualizationLocations = [];
          for (let location = furthestLocations[0]; location != undefined; ) {
            location = directions.map(d => location.clone().add(d)).filter(e => distanceMap[e.y][e.x] > 0 && distanceMap[e.y][e.x] == distanceMap[location.y][location.x] - 1)[0];
            if (location != undefined)
              visualizationLocations.push(location);
          }
          visualizationLocations.reverse();

          let solConsole = this.solConsole;
          solConsole.addLine(`Maximum number of doors: ${maxNumberOfDoors}.`);
          let solConsoleLine = solConsole.addLine();

          for (let location of visualizationLocations) {
            if (this.isStopping)
              return;

            pixelMap.drawPixel(location.x, location.y, pathColorIndex);            
            solConsoleLine.innerHTML = `Number of doors: ${Math.ceil(distanceMap[location.y][location.x] / 2)}.`;
            await delay(1);
          }
        }

        return maxNumberOfDoors;
      }
      else {
        // Find the number of rooms with a minimum distance of 2000 (at least 1000 doors aways)
        let numberOfRooms = 0;
        for (let x = 0; x < mapWidth; x++) {
          for (let y = 0; y < mapHeight; y++) {
            if (distanceMap[y][x] >= 2000) {
              if (x % 2 != 0 && y % 2 != 0) {
                numberOfRooms++;
              }
              if (visualization)
                pixelMap.drawPixel(x, y, pathColorIndex);
            }
          }
        }
        return numberOfRooms;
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
 * Puzzle route node class.
 */
class RouteNode {
  constructor() {
    /**
     * Type ("" - directions, "|" - branch operator, "+" - concatenation operator)
     * @type {string}
     */
    this.type = "";
    /**
     * Directions.
     * @type {Vector2D[]}
     */
    this.directions = [];
    /**
     * Child route nodes.
     * @type {RouteNode[]}
     */
    this.children = [];
  }

  /**
   * Finds all possible locations.
   * @param {Vector2D[]} allLocations All found locations.
   * @param {Set<string>} allLocationsSet Set of all found locations as strings.
   * @param {Vector2D[]} currentLocations Current locations before this node.
   * @returns {Vector2D[]} Current locations after this node.
   */
  findAllLocations(allLocations, allLocationsSet, currentLocations) {
    if (this.type == "") {
      currentLocations = currentLocations.map(e => e.clone());
      for (let step of this.directions) {
        currentLocations.forEach(currentLocation => {
          currentLocation.add(step);
          if (!allLocationsSet.has(`${currentLocation.x},${currentLocation.y}`)) {
            allLocationsSet.add(`${currentLocation.x},${currentLocation.y}`)
            allLocations.push(currentLocation.clone());
          }
          currentLocation.add(step);
          if (!allLocationsSet.has(`${currentLocation.x},${currentLocation.y}`)) {
            allLocationsSet.add(`${currentLocation.x},${currentLocation.y}`)
            allLocations.push(currentLocation.clone());
          }
        });
      }
    }

    if (this.type == "+")
      this.children.forEach(child => currentLocations = child.findAllLocations(allLocations, allLocationsSet, currentLocations));

    if (this.type == "|")
      currentLocations = this.children.map(child => child.findAllLocations(allLocations, allLocationsSet, currentLocations)).flat();

    currentLocations = currentLocations.filter((a, i) => currentLocations.findIndex(b => a.equals(b)) == i);
    return currentLocations;
  }
}