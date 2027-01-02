export function setRegisterMonth(month: string) {
	document.cookie = `register=${month}; Path=/; SameSite=Lax`;
}
