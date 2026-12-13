declare module "lunar-javascript" {
  export const Solar: {
    fromDate: (d: Date) => {
      getLunar: () => {
        getDayGanIndex:()=>number;
        getYearZhiIndex: () => number;
        getMonth: () => number;
        getDay: () => number;
        getTimeZhiIndex: () => number;
      };
    };
  };
}
