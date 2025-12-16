export const mockupRegionData = (count: number) => {
  return Array.from({ length: count }, (_, index) => ({
    name: `Region ${index}`,
  }));
};
