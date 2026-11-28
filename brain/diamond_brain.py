# DR-DK DIAMOND BRAIN 🧠👑
# ONE VISION. ONE SYSTEM. ONE JOURNEY.

class DiamondBrain:
    def __init__(self):
        self.name = "Diamond King"
        self.status = "ACTIVE"

    def think(self, question):
        print(f"🧠 Diamond Brain চিন্তা করতেছে: {question}")
        if "hello" in question.lower():
            return "Hello Raja! Ami Diamond King! 👑"
        elif "bangla" in question.lower():
            return "Ami Bangla bujhi bhai! 💎"
        else:
            return "Ami shikhtesi bhai, aste aste World OS hobo! 🌍"

# Test
brain = DiamondBrain()
print(brain.think("hello"))
