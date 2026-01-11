export function json<ResponseBody>(body: ResponseBody, init?: ResponseInit) {
  return new Response(JSON.stringify(body), {
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "*",
      "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS"
    },
    ...init
  });
}

export function error(message: string, status: number = 400) {
  return json({ message }, { status });
}
