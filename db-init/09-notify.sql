CREATE OR REPLACE FUNCTION notify_new_message() RETURNS trigger AS $$
DECLARE
  payload JSON;
BEGIN
  payload = json_build_object(
    'message_id', NEW.message_id,
    'for_user_id', NEW.for_user_id
  );
  PERFORM pg_notify('new_message', payload::text);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_new_message
AFTER INSERT ON messages
FOR EACH ROW EXECUTE FUNCTION notify_new_message();
