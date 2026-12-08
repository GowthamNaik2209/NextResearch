// The Daily's on/off switch: on unless DAILY_ENABLED is "0", the same variable the Daily crons and the
// morning email read. Server only (it is not a NEXT_PUBLIC_ variable): the site header, the root layout,
// the /daily pages, the sitemap and llms.txt read it and pass it down to client components as a prop.
export function dailyEnabled(flag: string | undefined = process.env.DAILY_ENABLED): boolean {
  return flag !== "0";
}
