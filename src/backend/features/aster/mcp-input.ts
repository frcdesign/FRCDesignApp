import z from "zod";

export const robotId = z.string().describe("The robot's id, from list_robots");
