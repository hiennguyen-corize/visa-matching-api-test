import Decimal from 'decimal.js';

export const PERCENT_RATE = 100;
export const NUMBER_OF_DECIMAL = 2;

export const calculateFee = (price: number, rate: number): number => {
  return new Decimal(price)
    .mul(rate)
    .div(PERCENT_RATE)
    .toDecimalPlaces(NUMBER_OF_DECIMAL)
    .toNumber();
};
