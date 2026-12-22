ALTER TABLE "quotes" ADD CONSTRAINT "quotes_id_request_key" UNIQUE("id","service_request_id");--> statement-breakpoint
ALTER TABLE "service_requests" ADD CONSTRAINT "service_requests_accepted_quote_fk" FOREIGN KEY ("accepted_quote_id","id") REFERENCES "public"."quotes"("id","service_request_id") ON DELETE restrict ON UPDATE no action;
