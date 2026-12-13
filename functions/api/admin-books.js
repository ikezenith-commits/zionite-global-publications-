export async function onRequestGet({env}) {
  try {
    return json((await catalog(env)).map(cleanProduct));
  } catch {
    return json({message:"Could not load books."},500);
  }
}
