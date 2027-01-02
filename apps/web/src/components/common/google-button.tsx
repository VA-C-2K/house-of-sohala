import { Form, useLocation } from "react-router";
import googleLogo from "~/assets/google.svg";
import { Button } from "~/components/ui/button";
import { useSay } from "~/store/store";

export function GoogleButton({ next }: { next?: string }) {
	const say = useSay();
	const { pathname } = useLocation();
	return (
		<Form method="post" action="/auth/google" reloadDocument>
			<input type="hidden" name="next" value={next ?? pathname} />
			<Button variant="main" type="submit">
				<img
					src={googleLogo}
					alt=""
					width={24}
					height={24}
					className="rounded-full bg-white p-0.5"
				/>
				{say("Continue with Google")}
			</Button>
		</Form>
	);
}
