# DON'T WAKE THE CAT
# A Midnight Snack Stealth Game

from rich.console import Console
from rich.panel import Panel

console = Console()


# -------------------------
# VARIABLES
# -------------------------

noise = 0
interest = 0
cat_awake = False
snack_name = ""


# -------------------------
# INTRODUCTION
# -------------------------

def intro():
    cat = r"""
     /\_/\
    ( o.o )
     > ^ <
    """

    console.print(cat)

    console.print(
        Panel(
            "[bold]A Midnight Snack Stealth Game[/bold]",
            title="🐱 DON'T WAKE THE CAT 🐱",
            width=55
        )
    )

    console.print()
    console.print("It's [bold]2 AM[/bold], and you're hungry.")
    console.print("You want to get a midnight snack from the kitchen.")
    console.print()
    console.print("But your cat is sleeping in the hallway... 😴")
    console.print()

    console.print("[bold yellow]MISSION:[/bold yellow]")
    console.print("Get a snack and make it back to your room.")
    console.print("[green]Try not to wake the cat.[/green]")
    console.print()


# -------------------------
# SHOW GAME STATUS
# -------------------------

def show_status():
    status = (
        f"🔊 Noise: [yellow]{noise}[/yellow]\n"
        f"🐱 Interest: [magenta]{interest}[/magenta]"
    )

    console.print()
    console.print(
        Panel(
            status,
            title="STATUS",
            width=30
        )
    )


# -------------------------
# FIRST TIME PASSING THE CAT
# -------------------------

def pass_cat():
    global noise
    global cat_awake

    console.print("[bold]How do you get past the cat?[/bold]")
    print("1. Step over the cat")
    print("2. Sneak past the cat")
    print("3. Move the cat")

    choice = input("Choose 1, 2, or 3: ")

    if choice == "1":
        noise += 1

        print()
        print("You carefully step over the cat.")
        console.print("[green]The cat is still sleeping. 😴[/green]")

    elif choice == "2":
        noise += 2

        print()
        console.print("[bold yellow]SQUEAK![/bold yellow]")
        print("You stepped on a cat toy.")
        print("The cat moves a little...")

    elif choice == "3":
        cat_awake = True

        print()
        print("You try to move the cat...")
        console.print("[bold red]The cat opens its eyes. 👀[/bold red]")

    else:
        print()
        print("Invalid choice.")


# -------------------------
# CHOOSE A SNACK
# -------------------------

def choose_snack():
    global noise
    global interest
    global snack_name

    print()
    console.print("[bold]You made it to the kitchen![/bold]")
    print()

    console.print("[bold]Choose your midnight snack:[/bold]")
    print("1. Cookies")
    print("2. Sandwich")
    print("3. Chicken")

    snack = input("Choose 1, 2, or 3: ")

    if snack == "1":
        snack_name = "cookies"
        noise += 2
        interest = 1

        print()
        console.print("[bold yellow]CRINKLE CRINKLE...[/bold yellow]")
        print("The cookie bag is louder than you expected.")

    elif snack == "2":
        snack_name = "sandwich"
        noise += 1
        interest = 2

        print()
        print("You quietly take the sandwich.")

    elif snack == "3":
        snack_name = "chicken"
        interest = 3

        print()
        print("You quietly take the chicken.")

    else:
        print()
        print("Invalid choice.")


# -------------------------
# CHECK IF THE CAT WAKES UP
# -------------------------

def check_cat():
    global cat_awake

    # The cat wakes up if it was already awake
    # OR if the noise level is 4 or higher.
    if cat_awake == True or noise >= 4:
        cat_awake = True

        print()
        print("You hear something behind you...")
        console.print("[bold red]The cat is awake. 👀[/bold red]")

    else:
        print()
        console.print("[green]The cat is still sleeping. 😴[/green]")


# -------------------------
# RETURN TO THE BEDROOM
# -------------------------

def return_to_room():
    global noise
    global cat_awake

    print()
    print("Now you need to get back to your room.")
    print("The cat is still sleeping in the hallway.")
    print()

    console.print("[bold]How do you get past the cat?[/bold]")
    print("1. Tiptoe past the cat")
    print("2. Step over the cat")
    print("3. Wait quietly")

    choice = input("Choose 1, 2, or 3: ")

    if choice == "1":
        noise += 1

        print()
        print("You slowly tiptoe past the cat...")

    elif choice == "2":
        noise += 2

        print()
        print("You carefully step over the cat...")

    elif choice == "3":
        print()
        print("You wait quietly...")

        # High-interest food can wake the cat.
        if interest >= 3:
            cat_awake = True

            print("The cat smells your food.")
            console.print("[bold red]Its eyes open. 👀[/bold red]")

        else:
            console.print("[green]The cat stays asleep. 😴[/green]")

    else:
        print()
        print("Invalid choice.")

    # Check the noise level again after passing the cat.
    if noise >= 4:
        cat_awake = True


# -------------------------
# CAT IS AWAKE
# -------------------------

def awake_cat():
    global noise
    global interest

    print()
    print("The cat looks at you...")
    print("Then it looks at your " + snack_name + ".")

    # LOW INTEREST
    if interest == 1:
        print()
        print("The cat doesn't seem interested.")
        console.print("[green]It goes back to sleep. 😴[/green]")

        snack_secured()

    # MEDIUM OR HIGH INTEREST
    elif interest >= 2:

        if interest == 2:
            print()
            console.print("[yellow]The cat starts following you. 🐈[/yellow]")

        elif interest >= 3:
            print()
            console.print(
                "[bold red]The cat REALLY wants your food. 👀[/bold red]"
            )

        print()
        console.print("[bold]What do you do?[/bold]")
        print("1. Share some food")
        print("2. Ignore the cat")
        print("3. Run")

        choice = input("Choose 1, 2, or 3: ")

        # SHARE
        if choice == "1":
            interest -= 2
            sharing_ending()

        # IGNORE
        elif choice == "2":
            print()
            print("You ignore the cat and keep walking.")

            if interest < 3:
                print("The cat follows you for a moment...")
                print("but eventually loses interest.")

                snack_secured()

            else:
                print("The cat keeps following you.")
                console.print("[bold red]It jumps for your food![/bold red]")

                cat_wins()

        # RUN
        elif choice == "3":
            noise += 3
            zoomies_ending()

        else:
            print()
            print("Invalid choice.")


# -------------------------
# ENDINGS
# -------------------------

def snack_secured():
    console.print()

    console.print(
        Panel(
            "You made it back to your room\n"
            f"with your {snack_name}.\n"
            "The cat leaves you alone.",
            title="🏆 SNACK SECURED",
            width=55
        )
    )


def sharing_ending():
    console.print()

    console.print(
        Panel(
            f"You give the cat a little bit of your {snack_name}.\n"
            "The cat stops to eat.\n"
            "You both get a midnight snack.",
            title="🐱 SHARING IS CARING",
            width=55
        )
    )


def cat_wins():
    console.print()

    console.print(
        Panel(
            "You try to protect your snack.\n"
            "The cat has other plans.\n"
            "Your snack is gone.",
            title="🍗 CAT WINS",
            width=55
        )
    )


def zoomies_ending():
    print()
    print("You run.")
    print("The cat runs after you.")
    print("You run faster.")
    print("The cat thinks this is a game.")
    print()

    console.print(
        Panel(
            "The zoomies have begun.\n"
            "Your midnight snack mission is officially out of control.",
            title="💨 3 A.M. ZOOMIES",
            width=55
        )
    )


# -------------------------
# START THE GAME
# -------------------------

intro()

pass_cat()

choose_snack()

show_status()

check_cat()


# If the cat is still sleeping,
# try to return to the bedroom.
if cat_awake == False:
    return_to_room()
    show_status()


# Decide which ending/path happens next.
if cat_awake == False:
    snack_secured()

else:
    awake_cat()