const f = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });
/** Shows paise as rupees, for example 129900 as ₹1,299. */
export const rupees = (paise: number) => "₹" + f.format(paise / 100);
