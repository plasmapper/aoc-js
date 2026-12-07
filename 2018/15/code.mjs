import { delay, Console, PixelMap, Vector2D } from "../../utility.mjs";

const wallColorIndex = 1;
const wallColor = "#999999";
const elfColorIndex = 2;
const elfColor = "#ffffff";
const goblinColorIndex = 3;
const goblinColor = "#ff0000";
const attackColorIndex = 4;
const attackColor = "#ffff00";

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
   * units: Unit[]
   * }} Map and units.
   */
  parse(input) {
    let consoleLine = this.solConsole.addLine("Parsing...");

    let units = [];
    let map = input.trim().split(/\r?\n/).map((line, y, lines) => {
      if (line.length != lines[0].length)
        throw new Error(`Invalid length of line ${y + 1}`);
      if (!/^[\.\#EG]+$/.test(line))
        throw new Error(`Invalid data in line ${y + 1}`);
      return line.split("").map((e, x) => {
        if (e == "E")
          units.push(new Unit(elfColorIndex, new Vector2D(x, y)))
        if (e == "G")
          units.push(new Unit(goblinColorIndex, new Vector2D(x, y)))
        return e == "#" ? wallColorIndex : 0
      });
    });

    consoleLine.innerHTML += " done.";
    return {map, units};
  }

  /**
   * Finds the outcome of the combat with elves having attack power of 3 (part 1) or elves having minimum attack power to suffer no losses (part 2).
   * @param {number} part Puzzle part.
   * @param {string} input Puzzle input.
   * @param {boolean} visualization Enable visualization.
   * @returns {number} Outcome of the combat with elves having attack power of 3 (part 1) or elves having minimum attack power to suffer no losses (part 2).
   */
  async solve(part, input, visualization) {
    try {
      this.isSolving = true;

      let {map, units} = this.parse(input);
      let elfStartAttackPower = part == 1 ? 3 : 4;
      let mapWidth = map[0].length;
      let mapHeight = map.length;

      let solConsole = this.solConsole;
      let pixelMap = new PixelMap(mapWidth, mapHeight);
      if (visualization) {
        if (part == 1)
          solConsole.addLine(`Elf attack power: ${elfStartAttackPower}.`)
        this.visContainer.append(pixelMap.container);
        pixelMap.palette[wallColorIndex] = wallColor;
        pixelMap.palette[elfColorIndex] = elfColor;
        pixelMap.palette[goblinColorIndex] = goblinColor;
        pixelMap.palette[attackColorIndex] = attackColor;
      }

      let initialUnits = units;
      let round;
      let part2Visualization = false;
      for (let elfAttackPower = elfStartAttackPower, elfLost = true; (part == 1 && elfAttackPower <= elfStartAttackPower) || (part == 2 && (elfLost || part2Visualization)); elfAttackPower++) {
        elfLost = false;
        units = initialUnits.map(e => new Unit(e.colorIndex, e.position.clone()));
        for (let unit of units) {
          if (unit.colorIndex == elfColorIndex)
            unit.attackPower = elfAttackPower;
        }

        pixelMap.draw(map);
        for (let unit of units)
          pixelMap.drawPixel(unit.position.x, unit.position.y, unit.colorIndex);

        let sortInReadingOrder = (array, positionGetter) => array.sort((a, b) =>
          positionGetter(a).y < positionGetter(b).y ? -1 : (positionGetter(a).y > positionGetter(b).y ? 1 : positionGetter(a).x - positionGetter(b).x))
        let directions = [new Vector2D(0, -1), new Vector2D(1, 0), new Vector2D(0, 1), new Vector2D(-1, 0)];

        round = 0;
        for (let combatEnd = false; !combatEnd && (part == 1 || !elfLost); round++) {

          // Sort units in reading order
          sortInReadingOrder(units, e => e.position);

          for (let unit of units) {
            if (this.isStopping)
              return;

            if (unit.hitPoints > 0) {
              let opponentColorIndex = unit.colorIndex == elfColorIndex ? goblinColorIndex : elfColorIndex;

              // Check if there are opponents
              if (units.find(e => e.colorIndex == opponentColorIndex && e.hitPoints > 0) == undefined)
                combatEnd = true;
              else {
                // Find routes to opponents
                let visitedSquares = new Set();
                let routes = [[unit.position.clone()]];
                visitedSquares.add(`${unit.position.x},${unit.position.y}`);
                for (let routeSearchIsfinished = false; !routeSearchIsfinished; ) {
                  let newRoutes = [];
                  for (let route of routes) {
                    let lastSquare = route[route.length - 1];
                    for (let direction of directions) {
                      let nextSquare = lastSquare.clone().add(direction);
                      if ((pixelMap.image[nextSquare.y][nextSquare.x] == 0 || pixelMap.image[nextSquare.y][nextSquare.x] == opponentColorIndex)
                          && !visitedSquares.has(`${nextSquare.x},${nextSquare.y}`)) {
                        let newRoute = route.slice();
                        newRoute.push(nextSquare);
                        let existingNewRouteToSameSquareIndex = newRoutes.findIndex(e => e[e.length - 1].x == nextSquare.x && e[e.length - 1].y == nextSquare.y);
                        // If several routes to the same square exist
                        if (existingNewRouteToSameSquareIndex >= 0) {
                          // If it's a route to the empty square keep the one with the first step to the square which is first in the reading order
                          if (pixelMap.image[nextSquare.y][nextSquare.x] == 0)
                            newRoutes[existingNewRouteToSameSquareIndex] = sortInReadingOrder([newRoutes[existingNewRouteToSameSquareIndex], newRoute], e => e[1])[0];
                          // If it's a route to the opponent keep the one with the penultimate step to the square which is first in the reading order
                          else
                            newRoutes[existingNewRouteToSameSquareIndex] = sortInReadingOrder([newRoutes[existingNewRouteToSameSquareIndex], newRoute], e => e[e.length - 2])[0];
                        }
                        else
                          newRoutes.push(newRoute);
                      }                  
                    }
                  }

                  routes = newRoutes;
                  if (routes.length == 0)
                    routeSearchIsfinished = true;
                  else {
                    for (let route of routes)
                      visitedSquares.add(`${route[route.length - 1].x},${route[route.length - 1].y}`);
                    let routesWithOpponents = routes.filter(e => pixelMap.image[e[e.length - 1].y][e[e.length - 1].x] == opponentColorIndex);
                    if (routesWithOpponents.length > 0) {
                      routes = routesWithOpponents;
                      routeSearchIsfinished = true;
                    }
                  }
                }

                // If a route or an opponent nearby found
                if (routes.length > 0) {
                  // Move to the opponent using the route with the penultimate step to the square which is first in the reading order
                  if (routes[0].length > 2) {
                    sortInReadingOrder(routes, e => e[e.length - 2]);
                    pixelMap.drawPixel(unit.position.x, unit.position.y, 0);
                    unit.position = routes[0][1];
                    pixelMap.drawPixel(unit.position.x, unit.position.y, unit.colorIndex);
                    if (visualization && (part == 1 || part2Visualization))
                      await delay(1);
                  }

                  // Attack the weakest opponent (or the one whose square is first in the reading order)
                  if (routes[0].length == 2 || routes[0].length == 3) {
                    let opponents = units.filter(e => e.hitPoints > 0 && e.colorIndex == opponentColorIndex && e.position.clone().subtract(unit.position).manhattanLength() == 1)
                    opponents.sort((a, b) => a.hitPoints < b.hitPoints ? -1 :
                      (a.hitPoints > b.hitPoints ? 1 : (a.position.y < b.position.y ? -1 : (a.position.y > b.position.y ? 1 : a.position.x - b.position.x))));
                    let opponent = opponents[0];
                    opponent.hitPoints -= Math.min(opponent.hitPoints, unit.attackPower);
                    if (visualization && (part == 1 || part2Visualization)) {
                      pixelMap.drawPixel(opponent.position.x, opponent.position.y, attackColorIndex);
                      await delay(1);
                      pixelMap.drawPixel(opponent.position.x, opponent.position.y, opponent.colorIndex);
                      await delay(1);
                    }
                    if (opponent.hitPoints <= 0) {
                      if (opponent.colorIndex == elfColorIndex)
                        elfLost = true;
                      pixelMap.drawPixel(opponent.position.x, opponent.position.y, 0);
                    }
                  }
                }                
              }
            }
          }

          units = units.filter(e => e.hitPoints > 0);
        }

        if (part == 2 && !elfLost && visualization) {
          if (!part2Visualization) {
            solConsole.addLine(`Elf attack power: ${elfAttackPower}.`)
            elfAttackPower--;
          }
          part2Visualization = !part2Visualization;
        }
      }

      return (round - 1) * units.reduce((acc, e) => acc + e.hitPoints, 0);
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
 * Puzzle unit class.
 */
class Unit {
  /**
   * @param {string} colorIndex Color index.
   * @param {Vector2D} position Position.
   */
  constructor(colorIndex, position) {
    /**
     * Color.
     * @type {number}
     */
    this.colorIndex = colorIndex;
    /**
     * Position.
     * @type {Vector2D}
     */
    this.position = position;
    /**
     * Attack power.
     * @type {number}
     */
    this.attackPower = 3;
    /**
     * Hit points.
     * @type {number}
     */
    this.hitPoints = 200;
  }
}