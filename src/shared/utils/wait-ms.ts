export const waitMs = (ms: number) =>
  new Promise((res) => {
    if (ms !== Infinity) {
      setTimeout(res, ms);
    }
  });
