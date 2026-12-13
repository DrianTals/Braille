braille_letters = {
    "1": "a", "12": "b", "14": "c", "145": "d", "15": "e",
    "124": "f", "1245": "g", "125": "h", "24": "i", "245": "j",
    "13": "k", "123": "l", "134": "m", "1345": "n", "135": "o",
    "1234": "p", "12345": "q", "1235": "r", "234": "s", "2345": "t",
    "136": "u", "1236": "v", "2456": "w", "1346": "x", "13456": "y",
    "1356": "z",
}

keydot = {
    "7": "1",
    "4": "2",
    "1": "3",
    "8": "4",
    "5": "5",
    "2": "6",
}

def main():
    print("Braille Learning Tool")

    while True:
        keys = input("Numpad: ").strip().replace(" ", "")

        if keys.lower() in ("q", "quit"):
            break
        if keys == "0":
            print("Letter: [space]")
            continue
        elif not keys or any(key not in keydot for key in keys):
            print("Use only 7, 8, 4, 5, 1, 2, or 0.")
            continue
        else:
            dots = "".join(sorted({keydot[key] for key in keys}))
            letter = braille_letters.get(dots)
            if letter is None:
                print("That dot pattern is not a letter.")
                continue

        print("Letter:", letter)


if __name__ == "__main__":
    main()
