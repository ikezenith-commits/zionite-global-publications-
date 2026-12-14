import {json,isAdmin,catalog,cleanProduct} from "../_utils.js";

export async function onRequestGet({request,env}) {
  if (!(await isAdmin(request,env)))
    return json({message:"Unauthorized"},401);

  try {
    return json((await catalog(env)).map(cleanProduct));
  } catch {
    return json({message:"Unable to load books."},500);
  }
}
