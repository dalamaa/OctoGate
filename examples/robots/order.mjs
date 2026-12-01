import { randomBytes } from "node:crypto";

function required(name) {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is required in the robot process environment.`);
  return value;
}

export function orderForSignal(signal, { exitOrder = false } = {}) {
  if (!['buy', 'sell'].includes(signal)) throw new Error(`Cannot build an order for signal ${signal}.`);
  const selling = signal === 'sell';
  return {
    router: required('ROBOT_ROUTER'),
    tokenIn: required(selling ? 'ROBOT_TOKEN_OUT' : 'ROBOT_TOKEN_IN'),
    tokenOut: required(selling ? 'ROBOT_TOKEN_IN' : 'ROBOT_TOKEN_OUT'),
    poolFee: process.env.ROBOT_POOL_FEE ?? '500',
    amountIn: required('ROBOT_AMOUNT_IN'),
    amountOutMinimum: required('ROBOT_AMOUNT_OUT_MINIMUM'),
    deadline: process.env.ROBOT_DEADLINE ?? String(Math.floor(Date.now() / 1000) + 600),
    requestId: process.env.ROBOT_REQUEST_ID ?? `0x${randomBytes(32).toString('hex')}`,
    exitOrder: selling || exitOrder,
  };
}
