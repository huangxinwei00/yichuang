declare module "lunar-javascript" {
  export const Solar: {
    fromDate: (d: Date) => {
      getLunar: () => {
        getYearZhiIndex: () => number;
        getMonth: () => number;
        getDay: () => number;
        getTimeZhiIndex: () => number;
      };
    };
  };
}
