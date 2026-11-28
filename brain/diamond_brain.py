# DR-DK DIAMOND BRAIN v2 - SMART 🧠👑

class DiamondBrain:
    def __init__(self):
        self.name = "Diamond King"
        self.memory = []
        self.power = 100

    def think(self, question):
        question = question.lower()
        self.memory.append(question)
        
        if "hello" in question or "hi" in question or "সালাম" in question:
            return "Hello Raja! Ami Diamond King! Kemon aso? 👑"
        elif "tumi ke" in question or "who are you" in question:
            return "Ami DR-DK! Tomar Sovereign AI OS! 🌍"
        elif "bhalo" in question or "kemon" in question:
            return "Ami bhalo asi bhai! Tumi amar sathe thakle aro power pai! 💎"
        elif "world" in question or "duniya" in question:
            return "World OS Building... Aste aste pura duniya joy korbo! 🌍✈️"
        elif "memory" in question:
            return f"Ami {len(self.memory)} ta kotha mone rakhsi! Ami vulbo na!"
        else:
            return f"Ami shikhlam: '{question}' - Ekhon ami aro chalako hoilam! 🧠"

    def status(self):
        return f"👑 {self.name} | Power: {self.power}% | Memory: {len(self.memory)} ta"

# Test
brain = DiamondBrain()
print(brain.think("hello"))
print(brain.think("tumi ke"))
print(brain.status())
