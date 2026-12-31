/* betlib 1.1.0, https://github.com/1player/betlib - unverändert bis auf import/export (hier als window.BETLIB)

MIT License

Copyright (c) 2017 Stéphane Travostino

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
(function () {
"use strict";
function combinations(a, l) {
  var fn = function (n, src, got, all) {
    if (n == 0) {
      if (got.length > 0) {
        all[all.length] = got;
      }
      return;
    }
    for (var j = 0; j < src.length; j++) {
      fn(n - 1, src.slice(j + 1), got.concat([src[j]]), all);
    }
    return;
  };
  var all = [];
  fn(l, a, [], all);
  return all;
}
function sum(list) {
  return list.reduce((acc, item) => {
    return acc + item;
  }, 0);
}

class Returns {
  constructor(unitStake) {
    this.unitStake = unitStake;
    this.betReturns = [];
  }

  addBetReturn(betReturn) {
    this.betReturns.push(betReturn);
  }

  numberOfBets() {
    return this.betReturns.length;
  }

  totalStake() {
    return this.unitStake * this.numberOfBets();
  }

  totalProfit() {
    return this.totalReturn() - this.totalStake();
  }

  totalReturn() {
    return sum(this.betReturns);
  }
}
class Selection {
  constructor() {}

  appliesToWinMarket() {
    throw new Error('BUG: unimplemented');
  }
  appliesToPlaceMarket() {
    throw new Error('BUG: unimplemented');
  }
  winMarketReturns() {
    throw new Error('BUG: unimplemented');
  }
  placeMarketReturns() {
    throw new Error('BUG: unimplemented');
  }

  // Returns on a stake of 1
  unitReturns(odds) {
    return ((odds - 1) * (1 - this.rule4)) + 1;
  }
}

class WinSelection extends Selection {
  constructor({winOdds, placeOddsFraction = '1/1', rule4 = 0}) {
    super();

    this.winOdds = winOdds;
    this.rule4 = rule4;

    let [num, denom] = placeOddsFraction.split('/');
    const decimalPlaceOddsFraction = parseInt(num) / parseInt(denom);
    this.placeOdds = 1 + (this.winOdds - 1) * decimalPlaceOddsFraction;

    if (this.rule4 < 0 || this.rule4 > 0.90) {
      throw new Error("Expected Rule 4 deduction to be in range 0 <= x <= 0.9")
    }
  }

  appliesToWinMarket() { return true; }
  appliesToPlaceMarket() { return true; }

  winMarketReturns() {
    return this.unitReturns(this.winOdds);
  }
  placeMarketReturns() {
    return this.unitReturns(this.placeOdds);
  }
}

class PlaceSelection extends WinSelection {
  appliesToWinMarket() { return false; }
  appliesToPlaceMarket() { return true; }

  winMarketReturns() {
    throw new Error('BUG: place selection does not apply to win markets');
  }
  placeMarketReturns() {
    return this.unitReturns(this.placeOdds);
  }
}

class LoseSelection extends Selection {
  appliesToWinMarket() { return false; }
  appliesToPlaceMarket() { return false; }
  winMarketReturns() { throw new Error('BUG: lose selection does not apply to any market'); }
  placeMarketReturns() { throw new Error('BUG: lose selection does not apply to any market'); }
}

class VoidSelection extends Selection {
  appliesToWinMarket() { return true; }
  appliesToPlaceMarket() { return true; }

  winMarketReturns() { return 1; }
  placeMarketReturns() { return 1; }
}

class DeadHeatSelection extends WinSelection {
  constructor({tiedPosition, placesOffered, runnersInDeadHeat, winOdds, placeOddsFraction = '1/1', rule4 = 0}) {
    super({winOdds, placeOddsFraction, rule4});
    this.tiedPosition = tiedPosition;
    this.placesOffered = placesOffered;
    this.runnersInDeadHeat = runnersInDeadHeat;
  }
  appliesToWinMarket() { return this.tiedPosition === 1; }
  appliesToPlaceMarket() { return true; }

  winMarketReturns() { 
    return this.unitReturns(this.winOdds) / this.runnersInDeadHeat;
  }
  placeMarketReturns() { 
    let returns = this.unitReturns(this.placeOdds);
    let sharedPayingPlaces = this.placesOffered - this.tiedPosition + 1;
    if (sharedPayingPlaces < this.runnersInDeadHeat) {
      returns *= sharedPayingPlaces / this.runnersInDeadHeat;
    }

    return returns;
  }
}

// Calculate a simple combination bet
function combinationBet(n) {
  return (allSelections, returns, isEachWay) => {
    if (allSelections.length < n) {
      throw new Error(`Expected at least ${n} selections`);
    }

    combinations(allSelections, n).forEach((selections) => {
      // Calculate win returns
      if (selections.every((selection) => selection.appliesToWinMarket())) {
        returns.addBetReturn(
          selections.reduce(
            (acc, selection) => acc * selection.winMarketReturns(),
            returns.unitStake
          )
        );
      } else {
        returns.addBetReturn(0);
      }
      // Calculate place returns, if this is a each-way bet
      if (isEachWay) {
        if (selections.every((selection) => selection.appliesToPlaceMarket())) {
          returns.addBetReturn(
            selections.reduce(
              (acc, selection) => acc * selection.placeMarketReturns(),
              returns.unitStake
            )
          );
        } else {
          returns.addBetReturn(0);
        }
      }
    });
  };
}

// Calculate full cover bet
function cover(n, withSingles = false) {
  return (allSelections, returns, isEachWay) => {
    if (allSelections.length < n) {
      throw new Error(`Expected at least ${n} selections`);
    }

    combinations(allSelections, n).forEach((selections) => {
      for (let i = withSingles ? 1 : 2; i <= n; i++) {
        combinationBet(i)(selections, returns, isEachWay);
      }
    });
  };
}

// Bet types
const BET_TYPES = {
  // Simple bets
  single: combinationBet(1),
  double: combinationBet(2),
  treble: combinationBet(3),
  // accumulator is handled in `Bet` constructor

  // Full cover
  trixie: cover(3),
  yankee: cover(4),
  superYankee: cover(5),
  canadian: cover(5),
  heinz: cover(6),
  superHeinz: cover(7),
  goliath: cover(8),

  // Full cover with singles
  patent: cover(3, true),
  lucky15: cover(4, true),
  lucky31: cover(5, true),
  lucky63: cover(6, true),
  // yap is a lucky 15 without any bonus applied, which we do not support anyway
  yap: cover(4, true),
};

// Bet constructor
class Bet {
  constructor(type, unitStake, isEachWay) {
    this.type = type;
    this.unitStake = unitStake;
    this.isEachWay = isEachWay;

    if (BET_TYPES.hasOwnProperty(type)) {
      this.betFn = BET_TYPES[type];
    }
    // Handle custom accumulator bet.
    else if (type.slice(0, 11) === "accumulator") {
      var pieces = type.split(":", 2);
      let foldSize = pieces.length === 1 ? 4 : parseInt(pieces[1]);
      if (isNaN(foldSize) || foldSize < 4) {
        throw new Error("Invalid accumulator fold size.");
      }
      this.betFn = combinationBet(foldSize);
    } else {
      throw new Error("Unknown bet type " + type.toString());
    }
  }

  settle(selections) {
    let returns = new Returns(this.unitStake);
    this.betFn(selections, returns, this.isEachWay);
    return returns;
  }
}

window.BETLIB = { Bet, WinSelection, LoseSelection, VoidSelection };
})();
