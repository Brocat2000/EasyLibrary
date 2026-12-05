/** 时钟抽象：返回"当前时间"，测试时可注入固定时间 */
export type Clock = () => Date;

export const defaultClock: Clock = () => new Date();
