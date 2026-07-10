export function mockReq({
  method = 'POST',
  body = {},
  cookies = {},
  headers = {},
  query = {},
} = {}) {
  return { method, body, cookies, headers, query };
}

export function mockRes() {
  const res = {
    statusCode: 200,
    headers: {},
    body: undefined,
  };
  res.status = (code) => {
    res.statusCode = code;
    return res;
  };
  res.json = (payload) => {
    res.body = payload;
    return res;
  };
  res.setHeader = (name, value) => {
    res.headers[name] = value;
  };
  res.getHeader = (name) => res.headers[name];
  return res;
}
