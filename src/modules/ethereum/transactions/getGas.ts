export const getGas = <T>(transaction: { gas?: T; gasLimit?: T }) => transaction.gas ?? transaction.gasLimit;
