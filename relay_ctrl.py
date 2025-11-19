from gpiozero import OutputDevice
import threading

class RelayController:
    def __init__(self, pin=18):
        self.pin = pin
        self.relay = self._make_relay()
        self.trigger_lock = threading.Lock()
        self.is_firing = False
        self.stop_firing_event = threading.Event()

    def _make_relay(self):
        """Создаёт новый OutputDevice в OFF-состоянии."""
        try:
            # active_high=False, initial_value=True = OFF
            return OutputDevice(self.pin, active_high=False, initial_value=True)
        except Exception as e:
            print(f"Error initializing relay: {e}")
            return None

    def fire(self, duration=1.0):
        """Закрывает старый relay, запускает новый, включает, ждёт, выключает и снова закрывает."""
        with self.trigger_lock:
            if self.is_firing:
                return
            self.is_firing = True

        self.stop_firing_event.clear()

        def _thread():
            try:
                # Если предыдущий был закрыт или не создан — создаём заново
                if self.relay is None:
                    self.relay = self._make_relay()

                print("FIRE")
                self.relay.on()

                # Ждём либо таймаут, либо stop_fire()
                self.stop_firing_event.wait(timeout=duration)

                print("STOP FIRE")

            finally:
                # Полностью закрываем после каждого цикла
                try:
                    self.relay.close()
                except Exception:
                    pass
                self.relay = None

                with self.trigger_lock:
                    self.is_firing = False

        threading.Thread(target=_thread, daemon=True).start()

    def stop_fire(self):
        """Прекратить немедленно, включая off() и close()."""
        self.stop_firing_event.set()
        if self.relay:
            try:
                self.relay.close()
            except Exception:
                pass
        self.relay = None

    def cleanup(self):
        """Гарантированно выключить и закрыть."""
        if self.relay:
            try:
                self.relay.close()
                print("Relay cleaned up")
            except Exception as e:
                print(f"Error during cleanup: {e}")
        self.relay = None
